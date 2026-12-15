"""Exercise the real Studio router against the N8 backend and a disposable database."""

import os
from datetime import datetime, timezone
from uuid import uuid4

import httpx
import psycopg
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from psycopg.conninfo import conninfo_to_dict
from psycopg.types.json import Jsonb

from canarias_site.api.studio import router
from src.core.auth import authentication

TOKEN = "local-studio-test-restricted-editor-only"
CARD = "/site/api/naturaleza/gran-canaria/natural-spaces/c-7"
PUBLIC = "/api/nature/gran-canaria/natural-spaces/c-7"


@pytest.fixture
def clients(monkeypatch):
    dsn = os.getenv("CC_NATURE_TEST_DATABASE_URL")
    backend = os.getenv("CC_NATURE_TEST_BACKEND_URL")
    if not dsn or not backend:
        pytest.skip("Run the N8 backend locally and set the dedicated test database URL.")
    config = conninfo_to_dict(dsn)
    assert config["host"] in {"127.0.0.1", "::1"}
    assert config["dbname"] == "canarias_cerca_nature_test"
    assert not config.keys() - {"host", "port", "dbname", "user", "password", "sslmode"}
    assert httpx.URL(backend).host in {"127.0.0.1", "::1"}
    assert not any(os.environ.get(key) for key in ("PGHOSTADDR", "PGSERVICE", "PGSERVICEFILE", "PGOPTIONS"))
    monkeypatch.setenv("CC_STUDIO_NATURE_API", backend)
    monkeypatch.setenv("CANARIAS_NATURE_STUDIO_TOKEN", "local-test-nature-studio-access-only")
    monkeypatch.setenv("SITE_DATABASE_URL", dsn)
    monkeypatch.setenv("EDITOR_TOKEN", TOKEN)
    app = FastAPI()
    app.middleware("http")(authentication)
    app.include_router(router)
    with psycopg.connect(dsn, autocommit=True) as db:
        assert db.execute("SELECT to_regnamespace('design')").fetchone()[0] is None
        db.execute("CREATE SCHEMA design")
        try:
            with TestClient(app) as client, httpx.Client(base_url=backend, trust_env=False) as website:
                try:
                    yield client, website, db
                finally:
                    client.portal.call(_shutdown_engines)
        finally:
            db.execute("DROP SCHEMA design CASCADE")


async def _shutdown_engines():
    from canarias_site.services.studio_auth import shutdown_engines
    await shutdown_engines()


def test_preview_revision_publication_and_rollback(clients):
    client, site, db = clients
    assert client.get(CARD).status_code == 401
    assert client.post(CARD + "/preview", json={}).status_code == 401
    auth = {"Authorization": f"Bearer {TOKEN}"}
    client.headers.update(auth)
    assert client.get("/site/naturaleza").status_code == 200

    existing = client.get(CARD)
    assert existing.status_code == 200, existing.text
    assert existing.headers["Cache-Control"] == "no-store"
    record = existing.json()["record"]
    original = site.get(PUBLIC).json()
    assert record["draft"]["copy"]["summary"] == original["summary"]

    bad_media = {**record["draft"], "media": str(uuid4()), "image": {}}
    assert client.post(CARD + "/preview", json=bad_media).status_code == 422

    media_id = uuid4()
    image = {
        "url": "https://images.example.invalid/reviewed.jpg",
        "alt": "Vegetación y dunas",
        "credit": "Equipo de campo",
    }
    db.execute(
        """INSERT INTO design.cc_studio_documents
           (id, kind, island, resource, record_key, published, draft, base_fingerprint,
            version, status, updated_at)
           VALUES (%s, 'media', 'gran-canaria', 'images', 'fixture', %s, %s,
                   'fixture', 1, 'published', %s)""",
        (media_id, Jsonb(image), Jsonb(image), datetime.now(timezone.utc)),
    )
    draft = record["draft"]
    draft["copy"]["summary"] = "Un sistema de dunas junto al Atlántico."
    draft["links"].pop()
    draft["media"] = str(media_id)
    draft["image"] = {
        "license": "CC BY 4.0",
        "license_url": "https://creativecommons.org/licenses/by/4.0/",
        "source_url": "https://images.example.invalid/rights",
        "url": "https://images.example.invalid/unapproved.jpg",
    }
    license_error = {**draft, "image": {**draft["image"], "license_url": "https://example.org"}}
    assert client.post(CARD + "/preview", json=license_error).status_code == 422

    request = {
        "identity": record["identity"], "payload": draft, "expected_version": 0,
        "base_fingerprint": record["base_fingerprint"],
    }
    bad_key = {**request, "identity": {**request["identity"], "record_key": "nuevo-c-7"}}
    assert client.put("/site/api/draft", json=bad_key).status_code == 404
    saved = client.put("/site/api/draft", json=request)
    assert saved.status_code == 200, saved.text
    assert client.put("/site/api/draft", json=request).status_code == 409
    assert site.get(PUBLIC).json() == original
    assert saved.json()["draft"]["image"]["url"] == image["url"]

    preview = client.post(CARD + "/preview", json=draft)
    assert preview.status_code == 200, preview.text
    assert preview.json()["preview"]["summary"] == draft["copy"]["summary"]

    url = "/site/api/documents/" + saved.json()["id"]
    assert client.post(url + "/publish", json={"expected_version": 1}).status_code == 422
    assert site.get(PUBLIC).json() == original
    publish = {"expected_version": 1, "review_confirmed": True}
    result = client.post(url + "/publish", json=publish)
    assert result.status_code == 200, result.text
    assert site.get(PUBLIC).json() == preview.json()["preview"]
    assert client.post(url + "/publish", json=publish).status_code == 409

    history = client.get(url + "/history").json()
    assert [row["version"] for row in history["items"]] == [2, 1, 0]
    restored = client.post(url + "/restore", json={"version": 0, "expected_version": 2})
    assert restored.status_code == 200, restored.text
    assert site.get(PUBLIC).json() == preview.json()["preview"]
    assert client.post(url + "/publish", json={"expected_version": 3, "review_confirmed": True}).status_code == 200
    assert site.get(PUBLIC).json() == original
    assert db.execute("SELECT count(*) FROM design.cc_studio_documents WHERE kind='nature'").fetchone() == (1,)
