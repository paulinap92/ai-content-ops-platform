"""Content Studio control plane. Public reads and editorial writes use separate sessions."""
from typing import Annotated
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response
from fastapi.responses import FileResponse, RedirectResponse
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from canarias_site.models.studio import StudioDocument
from canarias_site.services import studio as service, studio_media, studio_nature
from canarias_site.services.site_settings import SECTIONS, FEATURES, COPY_DEFAULTS, published_settings
from canarias_site.services.studio_auth import studio_session
from canarias_site.utils.islands import VALID_ISLANDS

router = APIRouter(tags=["content-studio"])
Session = Annotated[AsyncSession, Depends(studio_session)]
ASSETS = Path(__file__).resolve().parents[1] / "studio"




class Draft(BaseModel):
    model_config = ConfigDict(extra="forbid")
    identity: dict[str, str]
    payload: dict
    expected_version: int = Field(ge=0)
    base_fingerprint: str = Field(min_length=64, max_length=64)


class Version(BaseModel):
    expected_version: int = Field(ge=1)
    review_confirmed: bool = False


class Restore(Version):
    version: int = Field(ge=0)


class Upload(BaseModel):
    island: str
    filename: str = Field(min_length=1, max_length=180)
    data: str = Field(max_length=7_000_000)
    alt: str = Field("",max_length=300)
    credit: str = Field("",max_length=200)
    social_context: dict | None = None


def translate_error(exc):
    if isinstance(exc, HTTPException):
        raise exc
    raise HTTPException(400, str(exc)) from exc






@router.get("/site/", include_in_schema=False)
async def studio_page():
    return FileResponse(ASSETS / "index.html", headers={"Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"})


@router.get("/site/assets/{name}", include_in_schema=False)
async def studio_asset(name: str):
    if name not in {"data-monitor.js", "data-monitor.css", "monitor-navigation.js", "studio.js", "studio.css", "nature.js", "lugares.js", "recordPhotos.js", "visualStudio.js", "editorialText.js", "inspector.js", "charts.js", "socialTemplates.js", "originalGraphics.js", "graphicsModel.js", "graphics.css", "social-logo.png", "social-ai-decor.jpg"}:
        raise HTTPException(404)
    return FileResponse(ASSETS / name, headers={"Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"})






@router.get("/site/api/options", include_in_schema=False)
async def options(session: Session, response: Response):
    response.headers["Cache-Control"] = "no-store"
    return {"islands": list(VALID_ISLANDS), "sections": SECTIONS, "features": FEATURES, "copy_defaults": COPY_DEFAULTS, "media_upload_enabled": studio_media.enabled(), "nature_enabled": studio_nature.enabled()}


def nature_identity(island, resource, key="listing"):
    try:
        return service.validate_identity(
            dict(kind="nature", island=island, resource=resource, record_key=key)
        )
    except ValueError as exc:
        translate_error(exc)


@router.get("/site/naturaleza", include_in_schema=False)
async def nature_page():
    if not studio_nature.enabled():
        raise HTTPException(404)
    return FileResponse(
        ASSETS / "nature.html",
        headers={"Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"},
    )


@router.get("/site/api/naturaleza/{island}/{resource}", include_in_schema=False)
async def nature_catalog(island: str, resource: str, session: Session):
    nature_identity(island, resource)
    return await studio_nature.catalog(island, resource)


@router.get("/site/api/naturaleza/{island}/{resource}/{key}", include_in_schema=False)
async def nature_record(island: str, resource: str, key: str, session: Session):
    identity = nature_identity(island, resource, key)
    release = await studio_nature.options(identity)
    row = await session.scalar(service.document_query(identity))
    current = studio_nature.canonical(release, row.published if row else None)
    record = service.document_view(row) if row else {
        "id": None, "version": 0, "identity": identity, "status": "published",
        "draft": current, "base_fingerprint": service.fingerprint(current),
    }
    return {"record": record, "release": release, "current": current}


@router.post("/site/api/naturaleza/{island}/{resource}/{key}/preview", include_in_schema=False)
async def nature_preview(island: str, resource: str, key: str, payload: dict, session: Session):
    return await studio_nature.preview(session, nature_identity(island, resource, key), payload)


@router.get("/site/api/records", include_in_schema=False)
async def records(session: Session, kind: str, island: str, resource: str, q: str = Query("", max_length=200), offset: int = Query(0, ge=0), limit: int = Query(100, ge=1, le=100)):
    try:
        return await service.list_records(session, kind, island, resource, q, offset, limit)
    except ValueError as exc:
        translate_error(exc)


@router.get("/site/api/current", include_in_schema=False)
async def current(session: Session, kind: str, island: str, resource: str, record_key: str):
    try:
        identity=service.validate_identity(dict(kind=kind,island=island,resource=resource,record_key=record_key))
        value=service.json_value(await service.canonical_value(session,identity))
        return {"published":value,"base_fingerprint":service.fingerprint(value)}
    except ValueError as exc:translate_error(exc)


@router.put("/site/api/draft", include_in_schema=False)
async def save_draft(payload: Draft, session: Session):
    try:
        return await service.save_draft(session, **payload.model_dump())
    except ValueError as exc:
        translate_error(exc)


@router.post("/site/api/documents/{document_id}/publish", include_in_schema=False)
async def publish(document_id: str, payload: Version, session: Session):
    try:
        return await service.publish(session, document_id, payload.expected_version, payload.review_confirmed)
    except ValueError as exc:
        translate_error(exc)


@router.get("/site/api/documents/{document_id}/history", include_in_schema=False)
async def history(document_id: str, session: Session):
    try:
        return await service.history(session, document_id)
    except ValueError as exc:
        translate_error(exc)


@router.post("/site/api/documents/{document_id}/restore", include_in_schema=False)
async def restore(document_id: str, payload: Restore, session: Session):
    try:
        return await service.restore(session, document_id, version=payload.version, expected_version=payload.expected_version)
    except ValueError as exc:
        translate_error(exc)


@router.get("/site/api/media", include_in_schema=False)
async def media(session: Session, island: str):
    if island not in (*VALID_ISLANDS,"global"):
        raise HTTPException(400, "Unknown island")
    query=select(StudioDocument).where(StudioDocument.kind=="media")
    if island!="global":query=query.where(StudioDocument.island==island)
    rows=(await session.scalars(query.order_by(StudioDocument.updated_at.desc()).limit(200))).all()
    return {"items": [{**row.published,"media_id":str(row.id),"island":row.island} for row in rows if row.published], "upload_enabled": studio_media.enabled(),"storage":"R2" if studio_media.r2_enabled() else "Neon PostgreSQL"}


@router.post("/site/api/documents/{document_id}/rebase", include_in_schema=False)
async def rebase(document_id: str, payload: Version, session: Session):
    try:
        return await service.rebase(session, document_id, payload.expected_version)
    except ValueError as exc:
        translate_error(exc)


@router.get("/site/api/media/file", include_in_schema=False)
async def download_media(session: Session, media_url: str = Query(max_length=2048, alias="url")):
    data, mime = await studio_media.download(session, media_url)
    return Response(content=data, media_type=mime, headers={"Cache-Control": "private, no-store"})


@router.post("/site/api/media", include_in_schema=False)
async def upload(payload: Upload, session: Session):
    try:
        context = payload.social_context
        if context is not None:
            if set(context) != {"category", "style", "format", "record"} or context["category"] not in ("noticias","eventos","lugares","datos","guia") or context["style"] not in ("oficial","ai","original") or context["format"] not in ("ig","fb","wa","story"):
                raise ValueError("Nieprawidłowy szablon społecznościowy.")
            if context["record"] is not None:
                identity = context["record"]
                if not isinstance(identity, dict) or set(identity) != {"kind","island","resource","record_key"} or not all(isinstance(v,str) for v in identity.values()):
                    raise ValueError("Nieprawidłowe powiązanie grafiki z wpisem.")
                service.validate_identity(identity)
        return await studio_media.upload(session, payload.island, payload.filename, payload.data, payload.alt, payload.credit, social_context=context)
    except ValueError as exc:
        translate_error(exc)


class MediaMetadata(BaseModel):
    model_config=ConfigDict(extra='forbid')
    filename:str=Field(max_length=180)
    alt:str=Field('',max_length=300)
    credit:str=Field('',max_length=200)
    site_area:str=Field('',max_length=100)
    site_section:str=Field('',max_length=100)
    municipality:str=Field('',max_length=200)
    place:str=Field('',max_length=200)
    category:str=Field('',max_length=100)
    tags:list[str]=Field(default_factory=list,max_length=30)

@router.patch('/site/api/media/{media_id}',include_in_schema=False)
async def media_metadata(media_id:str,payload:MediaMetadata,session:Session):
    from uuid import UUID
    from datetime import datetime,timezone
    try:key=UUID(media_id)
    except ValueError:raise HTTPException(400,'Nieprawidłowe zdjęcie.')
    row=await session.get(StudioDocument,key,with_for_update=True)
    if not row or row.kind!='media':raise HTTPException(404,'Nie znaleziono zdjęcia.')
    value={**row.published,**payload.model_dump()}
    row.published=value;row.draft=value;row.version+=1;row.updated_at=datetime.now(timezone.utc)
    await session.commit()
    return {**value,'media_id':str(row.id),'island':row.island}


@router.get('/site/api/lugares-catalog', include_in_schema=False)
async def lugares_catalog(session: Session, q: str = Query('', max_length=200), island: str = Query('', max_length=50), state: str = Query('', pattern='^(|published|blocked)$')):
    from canarias_site.services.visual_studio import release_catalog
    return await release_catalog(session, q=q, island=island, state=state)


@router.get('/site/api/open-record', include_in_schema=False)
async def open_record(session: Session, kind: str, island: str, resource: str, record_key: str):
    from canarias_site.services.visual_studio import open_record
    return await open_record(session, dict(kind=kind,island=island,resource=resource,record_key=record_key))


@router.get('/site/api/site-manifest', include_in_schema=False)
async def site_manifest(session: Session):
    from canarias_site.services.visual_studio import site_manifest
    return await site_manifest()
