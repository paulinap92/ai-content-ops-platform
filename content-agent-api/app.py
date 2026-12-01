import logging
import os
from contextlib import asynccontextmanager
from typing import AsyncGenerator

from beanie import init_beanie
from fastapi import Depends, FastAPI, HTTPException, Path, Response
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from motor.motor_asyncio import AsyncIOMotorClient

from src.agent.graph import build_content_agent
from src.events.graph import build_event_import_graph
from src.api.error_handlers import register_error_handlers
from src.api.v1.content import router as content_router
from src.api.v1.events import router as events_router
from src.api.v1.photos import router as photos_router
from src.api.v1.studio import router as studio_router
from canarias_site.api.studio import router as site_editor_router
from canarias_site.api.lugares import router as lugares_editor_router
from canarias_site.api.inspection import router as inspection_router
from canarias_site.api.noticias import router as noticias_router
from canarias_site.api.graphics import router as graphics_router
from src.core.auth import router as auth_router, authentication
from src.core.config import settings
from src.core.persistence import create_editor_checkpointer
from src.core import document_store
from src.domain.documents import (
    ContentDocument,
    EventSourceCatalogStateDocument,
    EventSourceDocument,
    EventSourceReviewDocument,
    PhotoDocument,
)
from src.services.agent_service import AgentService
from src.services.canarias_publisher import CanariasPublisherService
from src.services.event_source_service import EventSourceService
from src.services.event_import_service import EventImportService
from src.services.photo_service import PhotoService
from src.services.photo_source import build_photo_source

logging.basicConfig(
    format="%(asctime)s — %(name)s — %(levelname)s — %(message)s",
    level=logging.INFO,
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    logger.info("Starting canarias-cerca-editor-agent ...")
    app.state.storage_ready = False
    app.state.storage_backend = settings.editor_storage
    motor_client = None
    if settings.editor_storage == "postgres" and not (settings.editor_database_url or settings.site_database_url):
        logger.warning("Editor requires private database configuration; public site is unaffected")
        yield
        return

    try:
        if settings.editor_storage == "postgres":
            value = settings.editor_database_url or settings.site_database_url
            await document_store.initialize(value.get_secret_value())
        elif settings.editor_storage == "mongodb":
            motor_client = AsyncIOMotorClient(settings.mongodb_uri, serverSelectionTimeoutMS=5000)
            app.state.mongo_client = motor_client
            await init_beanie(database=motor_client[settings.mongodb_db_name], document_models=[ContentDocument, PhotoDocument, EventSourceDocument, EventSourceCatalogStateDocument, EventSourceReviewDocument])
        else:
            raise ValueError("EDITOR_STORAGE must be mongodb or postgres")

        with create_editor_checkpointer() as checkpointer:
            graph = build_content_agent(checkpointer=checkpointer)
            event_graph = build_event_import_graph(checkpointer=checkpointer)
            agent_service = AgentService(
                graph=graph,
                max_workers=settings.max_concurrent_agents,
            )
            app.state.agent_service = agent_service

            photo_source = build_photo_source(
                source_name=settings.photo_source,
                local_root=settings.photo_local_root,
                drive_root_folder_id=settings.google_drive_root_folder_id,
                google_service_account_file=settings.google_service_account_file,
            )
            app.state.photo_service = PhotoService(photo_source)
            app.state.canarias_publisher = CanariasPublisherService()
            event_source_service = EventSourceService()
            await event_source_service.ensure_seeded()
            app.state.event_source_service = event_source_service
            event_import_service = EventImportService(
                graph=event_graph,
                source_service=event_source_service,
                max_workers=min(settings.max_concurrent_agents, 2),
            )
            app.state.event_import_service = event_import_service
            app.state.storage_ready = True

            logger.info(
                "Canarias Cerca editor agent ready (photo_source=%s)",
                settings.photo_source,
            )
            yield

            await agent_service.shutdown()
            await event_import_service.shutdown()
    finally:
        if motor_client:
            motor_client.close()
        if settings.editor_storage == "postgres":
            await document_store.shutdown()
        from canarias_site.services.studio_auth import shutdown_engines
        await shutdown_engines()
        logger.info("Canarias Cerca editor agent stopped")


def create_app() -> FastAPI:
    app = FastAPI(
        title="Canarias Cerca Content Editor",
        description=(
            "Human-in-the-loop agent pomagający przygotowywać i tłumaczyć treści "
            "dla Canarias Cerca. Finalny wynik to JSON gotowy do review/importu; "
            "finalny pakiet może być wysłany jako draft do editora Canarias Cerca. Photo Manager skanuje foldery/Drive i prowadzi kolejkę review zdjęć. Event Importer ma osobny lokalny LangGraph: crawl → clean → extract → validate → human_review."
        ),
        version="0.11.0",
        lifespan=lifespan,
        docs_url="/docs",
        redoc_url="/redoc",
    )

    register_error_handlers(app)
    app.middleware("http")(authentication)
    app.include_router(auth_router)
    app.include_router(content_router)
    app.include_router(events_router)
    app.include_router(photos_router)
    app.include_router(studio_router)
    app.include_router(site_editor_router)
    from canarias_site.api.data_monitor import router as data_monitor_router
    app.include_router(data_monitor_router)
    app.include_router(lugares_editor_router)
    app.include_router(inspection_router)
    app.include_router(noticias_router)
    app.include_router(graphics_router)
    if os.getenv("CC_STUDIO_LOCAL") == "1":
        from canarias_site.models.studio import StudioAsset
        from canarias_site.services.studio_auth import studio_session

        @app.get("/studio-local-media/{digest}", include_in_schema=False)
        async def local_media(digest: str = Path(pattern=r"^[0-9a-f]{64}$"),
                              session=Depends(studio_session)):
            asset = await session.get(StudioAsset, digest)
            if asset is None:
                raise HTTPException(404)
            return Response(content=asset.data, media_type=asset.mime_type)

    @app.get("/studio-runtime.js", include_in_schema=False)
    async def studio_runtime():
        if os.getenv("CC_STUDIO_LOCAL") == "1":
            script = 'window.CC_STUDIO_SITE = "http://127.0.0.1:5501";'
        else:
            script = ""
        return Response(content=script, media_type="application/javascript")

    app.mount("/static", StaticFiles(directory="static"), name="static")

    @app.get("/", include_in_schema=False)
    async def editor_ui() -> FileResponse:
        return FileResponse("static/index.html")

    @app.get("/health/live", include_in_schema=False)
    async def live():
        return {"status": "ok", "service": "content-editor"}

    @app.get("/health/ready", include_in_schema=False)
    async def readiness():
        from fastapi.responses import JSONResponse
        from src.core.readiness import editor_ready
        ready = await editor_ready(app)
        return JSONResponse({"status": "ok" if ready else "not_ready"}, status_code=200 if ready else 503)

    return app


app = create_app()


@app.get("/health", tags=["Health"])
async def health() -> dict[str, object]:
    return {
        "status": "ok",
        "service": "canarias-cerca-editor-agent",
        "instance": os.environ.get("HOSTNAME", "unknown"),
        "env": settings.app_env,
        "photo_source": settings.photo_source,
        "drive_configured": settings.photo_source=="drive",
        "ai_provider": settings.model_provider,
        "missing_ai_key": None if settings.ai_configured else ("OPENAI_API_KEY" if settings.model_provider=="openai" else "ANTHROPIC_API_KEY"),
        "editor_language": settings.editor_language,
        "content_languages": list(settings.content_language_codes),
        "canarias_publish_enabled": settings.canarias_publish_enabled,
        "ai_configured": settings.ai_configured,
        "storage_backend": settings.editor_storage,
        "storage_ready": getattr(app.state, "storage_ready", False),
    }

