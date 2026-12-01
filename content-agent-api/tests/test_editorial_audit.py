from datetime import datetime, timezone
from types import SimpleNamespace

from canarias_site.services.editorial_audit import content_hash, describe, subject


def test_audit_ignores_publication_workflow():
    payload = {"title": "Teide", "description": "Original", "hidden": False}
    assert content_hash(payload) == content_hash({**payload, "hidden": True, "status": "published"})
    assert content_hash(payload) != content_hash({**payload, "description": "Changed"})
    assert content_hash(payload) != content_hash({**payload, "image_url": "https://example.com/image.jpg"})


def test_latest_decision_and_changed_content():
    now = datetime.now(timezone.utc)
    review = SimpleNamespace(action="audited", content_fingerprint="original", created_at=now, actor="Editor", notes="OK")
    assert describe(review, review, "original")["audited"]
    assert not describe(review, review, "changed")["audited"]
    revoked = SimpleNamespace(action="revoked", content_fingerprint="original")
    assert not describe(revoked, review, "original")["audited"]
    assert describe(revoked, review, "original")["auditor"] == "Editor"
    invalidated = SimpleNamespace(action="invalidated", content_fingerprint="changed")
    assert not describe(invalidated, review, "original")["audited"]


def test_calendar_month_is_not_a_distinct_audit():
    identity = dict(kind="calendar", island="tenerife", resource="2026-12", record_key="event")
    assert subject(identity) == subject({**identity, "resource": "2027-01"})
    assert subject(identity) != subject({**identity, "record_key": "other"})
