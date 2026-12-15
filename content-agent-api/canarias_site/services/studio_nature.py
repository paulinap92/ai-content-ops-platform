"""Adapter from the shared Studio revision service to the reviewed Naturaleza release."""

import os
from uuid import UUID

import httpx
from fastapi import HTTPException
from sqlalchemy import select

from canarias_site.models.studio import StudioDocument

RESOURCES = ("natural-spaces", "fauna", "flora")


def enabled():
    return bool(os.getenv("CC_STUDIO_NATURE_API") and os.getenv("CANARIAS_NATURE_STUDIO_TOKEN"))


async def _release(island, resource, key=None, payload=None):
    if not enabled():
        raise HTTPException(404, "Naturaleza jest wyłączona.")
    if key is not None and not (
        1 <= len(key) <= 80 and key.isascii() and all(c.isalnum() or c == "-" for c in key)
    ):
        raise HTTPException(422, "Nieprawidłowy klucz karty.")
    url = os.environ["CC_STUDIO_NATURE_API"].rstrip("/") + f"/api/nature/_studio/{island}/{resource}"
    if key is not None:
        url += f"/{key}"
    headers = {"Authorization": f"Bearer {os.environ['CANARIAS_NATURE_STUDIO_TOKEN']}"}
    try:
        async with httpx.AsyncClient(timeout=8, follow_redirects=False) as client:
            if payload is None:
                reply = await client.get(url, headers=headers)
            else:
                reply = await client.post(url + "/preview", headers=headers, json=payload)
        if reply.status_code == 404:
            raise HTTPException(404, "Brak zweryfikowanej karty lub pakietu Naturaleza.")
        if reply.status_code in (409, 422):
            raise HTTPException(reply.status_code, reply.json()["detail"])
        reply.raise_for_status()
        return reply.json()
    except (httpx.HTTPError, ValueError) as exc:
        raise HTTPException(503, "Pakiet Naturaleza jest niedostępny.") from exc


async def catalog(island, resource):
    return await _release(island, resource)


async def options(identity):
    return await _release(identity["island"], identity["resource"], identity["record_key"])


def canonical(release, published):
    payload = release["payload"]
    if published and published["basis"] == payload["basis"]:
        return published
    return payload


async def preview(session, identity, payload):
    if set(payload) != {"copy", "sources", "links", "basis", "image", "media"}:
        raise HTTPException(422, "Nieprawidłowy formularz Naturaleza.")
    return await _release(
        identity["island"], identity["resource"], identity["record_key"],
        await resolve_image(session, identity["island"], payload),
    )


async def resolve_image(session, island, payload):
    media = payload.get("media")
    if media is None:
        return payload
    try:
        media_id = UUID(media)
    except (TypeError, ValueError, AttributeError) as exc:
        raise HTTPException(422, "Wybierz zdjęcie z biblioteki.") from exc
    document = await session.scalar(select(StudioDocument).where(
        StudioDocument.id == media_id,
        StudioDocument.kind == "media",
        StudioDocument.island == island,
    ).with_for_update(read=True))
    image = payload.get("image")
    if not document or not document.published or not isinstance(image, dict):
        raise HTTPException(422, "Wybierz zdjęcie z biblioteki i uzupełnij licencję.")
    if set(image) - {"url", "alt", "credit", "license", "license_url", "source_url"}:
        raise HTTPException(422, "Nieprawidłowe pola zdjęcia.")
    published = document.published
    return {
        **payload,
        "media": str(media_id),
        "image": {**image, **{key: published.get(key) for key in ("url", "alt", "credit")}},
    }
