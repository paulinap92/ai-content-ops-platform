import pytest
from fastapi import HTTPException
from canarias_site.api import data_monitor as monitor


def test_production_monitor_uses_dedicated_read_token(monkeypatch):
    monkeypatch.delenv("CC_LOCAL_6G", raising=False)
    monkeypatch.setenv("CC_MONITOR_MODE", "production")
    monkeypatch.setenv("CC_MONITOR_API_ORIGIN", "https://canarias-cerca-api.onrender.com")
    monkeypatch.setenv("CC_MONITOR_READ_TOKEN", "dedicated-read-credential-" * 2)
    assert monitor.backend() == ("https://canarias-cerca-api.onrender.com", "dedicated-read-credential-" * 2)
    monkeypatch.setenv("CC_MONITOR_API_ORIGIN", "https://other.example")
    with pytest.raises(HTTPException):
        monitor.backend()


@pytest.mark.asyncio
async def test_production_manual_flag_cannot_enable_writes(monkeypatch):
    monkeypatch.setenv("CC_MONITOR_MODE", "production")
    monkeypatch.setenv("CC_MONITOR_MANUAL_ENABLED", "1")
    with pytest.raises(HTTPException) as error:
        await monitor.run("ign.seismic", monitor.Manual(idempotency_key="must-not-queue"))
    assert error.value.status_code == 403
