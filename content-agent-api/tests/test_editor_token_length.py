"""Regression coverage for the Studio password length contract."""
import pytest
from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient
from src.core.auth import authentication, configured_token, router


@pytest.mark.parametrize("length", [15, 16, 32])
def test_configured_token_length(monkeypatch, length):
    token = "x" * length
    monkeypatch.setenv("EDITOR_TOKEN", token)
    if length < 16:
        with pytest.raises(HTTPException) as exc:
            configured_token()
        assert exc.value.status_code == 503
    else:
        assert configured_token() == token


def test_sixteen_character_token_keeps_authentication(monkeypatch):
    token = "test-16-char-key"
    assert len(token) == 16
    monkeypatch.setenv("EDITOR_TOKEN", token)
    app = FastAPI()
    app.middleware("http")(authentication)
    app.include_router(router)

    @app.get("/private")
    async def private():
        return {"ok": True}

    with TestClient(app, base_url="https://editor.example") as client:
        assert client.get("/private").status_code == 401
        assert client.post("/auth/login", json={"token": "incorrect"}).status_code == 401
        assert client.post("/auth/login", json={"token": token}).status_code == 200
        assert client.get("/private").status_code == 200
        assert client.post("/auth/logout").status_code == 200
        assert client.get("/private").status_code == 401
