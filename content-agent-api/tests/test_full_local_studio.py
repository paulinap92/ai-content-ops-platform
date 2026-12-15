import os

from fastapi.testclient import TestClient
import pytest

from app import create_app
from src.core.studio_local import local_database_url
from src.services.social_service import SocialDraft


@pytest.fixture
def local_settings(monkeypatch):
    url = "postgresql://cc_studio:test@studio-db:5432/canarias_studio_local"
    monkeypatch.setenv("CC_STUDIO_LOCAL", "1")
    monkeypatch.setenv("EDITOR_STORAGE", "postgres")
    monkeypatch.setenv("SITE_DATABASE_URL", url)
    monkeypatch.setenv("EDITOR_DATABASE_URL", url)
    return url


@pytest.mark.usefixtures("local_settings")
@pytest.mark.parametrize("site", [
    "postgresql://cc_studio:test@ep-test.neon.tech:5432/canarias_studio_local",
    "postgresql://cc_studio:test@studio-db:5432/canarias_cerca_jobs_test",
    "postgresql://cc_studio:test@studio-db:5432/canarias_studio_local?host=ep-test.neon.tech",
])
def test_local_database_rejects_foreign_host_database_or_overrides(monkeypatch, site):
    monkeypatch.setenv("SITE_DATABASE_URL", site)
    monkeypatch.setenv("EDITOR_DATABASE_URL", site)
    with pytest.raises(RuntimeError, match="Refusing"):
        local_database_url()


def test_full_local_session_nav_and_monitor_share_application(local_settings, monkeypatch):
    from canarias_site.api import data_monitor

    async def mock_monitor(*args, **kwargs):
        return {"items": [{"job_id": "local", "manual_available": False}]}

    monkeypatch.setattr(data_monitor, "proxy", mock_monitor)
    client = TestClient(create_app(), base_url="http://127.0.0.1:8004")
    assert client.get("/site/api/options").status_code == 401
    login = client.post("/auth/login", json={"token": os.environ["EDITOR_TOKEN"]})
    assert "cc_local_studio_session" in login.cookies
    for view in ("preview", "places", "calendar", "guide", "templates", "database", "home"):
        response = client.get("/site/", params={"view": view})
        assert response.status_code == 200 and "id=\"open-monitor\"" in response.text
    for view in ("events", "noticias", "photos", "editor", "social"):
        response = client.get("/", params={"view": view})
        assert response.status_code == 200 and f'id="view-{view}"' in response.text
    assert "http://127.0.0.1:5501" in client.get("/studio-runtime.js").text
    assert client.get("/site/monitor").status_code == 200
    assert client.get("/site/api/data-monitor").json()["items"][0]["job_id"] == "local"
    assert client.post("/site/api/data-monitor/jobs/local/requests",
                       json={"idempotency_key": "check"}).status_code == 403
    assert client.post("/auth/logout").status_code == 200
    assert client.get("/site/api/data-monitor").status_code == 401


def test_local_upload_is_accepted_by_social_drafts_only_in_local_profile(local_settings, monkeypatch):
    local_url = "http://127.0.0.1:8004/studio-local-media/" + "a" * 64
    fields = {"title": "Local test", "caption": "Local test", "platforms": ["instagram"]}
    assert SocialDraft(**fields, image_url=local_url).image_url == local_url
    for bad_url in (local_url + "?external=1", local_url.replace("8004", "8068")):
        with pytest.raises(ValueError, match="HTTPS"):
            SocialDraft(**fields, image_url=bad_url)
    monkeypatch.delenv("CC_STUDIO_LOCAL")
    with pytest.raises(ValueError, match="HTTPS"):
        SocialDraft(**fields, image_url=local_url)


@pytest.mark.asyncio
async def test_local_manifest_uses_local_copy_without_network(local_settings):
    from canarias_site.services.visual_studio import site_manifest

    data = await site_manifest()
    assert data["schema_version"] == 1
    assert all(row["path"].startswith("/") and not row["path"].startswith("//") for row in data["routes"])
    assert {"news", "calendar", "explore", "guide"} <= {row["section"] for row in data["routes"]}
