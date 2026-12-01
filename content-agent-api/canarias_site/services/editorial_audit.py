"""Private editorial audit ledger, independent of publishing and approval."""
from datetime import datetime, timezone

from fastapi import HTTPException
from sqlalchemy import select, text, update

from canarias_site.models.studio import EditorialAuditEvent
from canarias_site.services import studio

SUPPORTED = {"news", "guide", "explore", "calendar", "live-point"}
NON_CONTENT = {
    "hidden", "publication_status", "status", "review_status", "verification_status",
    "updated_at", "created_at", "published_at", "editor_notes", "editorial_override",
    "cc_review_status", "cc_verification_status", "cc_last_verified_at",
    "cc_reviewed_at", "cc_reviewed_by", "cc_style_approved", "cc_revision",
}


def subject(identity):
    return studio.fingerprint({
        **identity, "resource": "calendar" if identity["kind"] == "calendar" else identity["resource"]
    })


def content_hash(payload):
    value = {}
    for key, item in (payload or {}).items():
        if key in NON_CONTENT or key.startswith("_") or item is None or item == "" or item == []:
            continue
        if key == "sources" and isinstance(item, list):
            item = [{k: s.get(k) for k in ("url", "title")} if isinstance(s, dict) else s for s in item]
        value[key] = item
    return studio.fingerprint(value)


def describe(last, reviewed, fingerprint):
    valid = bool(last and last.action == "audited" and last.content_fingerprint == fingerprint)
    return {
        "audited": valid,
        "status": "Auditado" if valid else "No auditado",
        "last_audited_at": reviewed.created_at.isoformat() if reviewed else None,
        "auditor": reviewed.actor if reviewed else None,
        "notes": reviewed.notes if reviewed else "",
        "reason": "content_changed" if last and (last.action == "invalidated" or last.action == "audited" and not valid) else None,
        "fingerprint": fingerprint,
    }


async def latest_events(session, keys, audited_only=False):
    if not keys:
        return {}
    query = select(EditorialAuditEvent).where(EditorialAuditEvent.subject.in_(keys))
    if audited_only:
        query = query.where(EditorialAuditEvent.action == "audited")
    query = query.distinct(EditorialAuditEvent.subject).order_by(EditorialAuditEvent.subject, EditorialAuditEvent.id.desc())
    return {row.subject: row for row in (await session.scalars(query)).all()}


async def annotate(session, items):
    relevant = [item for item in items if item["identity"]["kind"] in SUPPORTED]
    keys = list({subject(item["identity"]) for item in relevant})
    latest = await latest_events(session, keys)
    reviewed = await latest_events(session, keys, True)
    for item in relevant:
        key = subject(item["identity"])
        item["audit"] = describe(latest.get(key), reviewed.get(key), content_hash(item["draft"]))
    return items


def append(session, key, action, fingerprint, actor, notes=""):
    session.add(EditorialAuditEvent(
        subject=key, action=action, content_fingerprint=fingerprint,
        actor=actor, notes=notes, created_at=datetime.now(timezone.utc)
    ))


async def invalidate(session, identity, before, after):
    if identity["kind"] not in SUPPORTED:
        return
    old, new = content_hash(before), content_hash(after)
    if old == new:
        return
    key = subject(identity)
    last = (await latest_events(session, [key])).get(key)
    if last and last.action == "audited":
        append(session, key, "invalidated", new, "system", "Editorial content changed")


async def move_subject(session, old_identity, new_identity):
    old, new = subject(old_identity), subject(new_identity)
    if old != new:
        await session.execute(update(EditorialAuditEvent).where(EditorialAuditEvent.subject == old).values(subject=new))


async def snapshot(session, identity, lock=False):
    from canarias_site.services.visual_studio import open_record
    identity = studio.validate_identity(identity)
    if identity["kind"] not in SUPPORTED:
        raise HTTPException(400, "Tipo de contenido no auditable.")
    if lock:
        await session.execute(text("SELECT pg_advisory_xact_lock(hashtextextended(:key, 0))"),
                              {"key": "studio:" + studio.fingerprint(identity)})
        await session.scalar(studio.document_query(identity).with_for_update())
    item = await open_record(session, identity)
    if lock and item["identity"] != identity:
        raise HTTPException(409, "Abre de nuevo el contenido antes de auditar.")
    return item


async def read(session, identity):
    item = await snapshot(session, identity)
    await annotate(session, [item])
    rows = (await session.scalars(select(EditorialAuditEvent)
            .where(EditorialAuditEvent.subject == subject(item["identity"]))
            .order_by(EditorialAuditEvent.id.desc()).limit(100))).all()
    return {**item["audit"], "record_version": item["version"], "base_fingerprint": item["base_fingerprint"], "identity": item["identity"], "history": [
        {"action": row.action, "actor": row.actor, "notes": row.notes,
         "created_at": row.created_at.isoformat(), "fingerprint": row.content_fingerprint}
        for row in rows
    ]}


async def change(session, identity, audited, actor, notes, expected_fingerprint):
    item = await snapshot(session, identity, lock=True)
    current = content_hash(item["draft"])
    if current != expected_fingerprint:
        raise HTTPException(409, "El contenido cambió. Vuelve a abrirlo antes de auditar.")
    actor = actor.strip()
    if not actor:
        raise HTTPException(422, "Indica el nombre del auditor.")
    key = subject(item["identity"])
    append(session, key, "audited" if audited else "revoked", current, actor, notes.strip())
    await session.commit()
    return await read(session, item["identity"])
