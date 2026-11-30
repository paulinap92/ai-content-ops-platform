"""Authenticated, read-only HTTP check for full local Studio on port 8004."""

import os
from urllib.parse import quote

import httpx


BASE = "http://127.0.0.1:8004"
PAGES = {
    "/site/?view=preview": "visual-frame",
    "/site/?view=places": "open-lugares",
    "/site/lugares": "open-lugares",
    "/?view=events": "view-events",
    "/site/?view=calendar": "open-calendar",
    "/?view=noticias": "view-noticias",
    "/site/?view=guide": "open-articles",
    "/?view=photos": "view-photos",
    "/site/?view=templates": "open-templates",
    "/site/?view=database": "open-database",
    "/?view=editor": "view-editor",
    "/?view=social": "view-social",
    "/site/?view=home": "open-settings",
    "/site/monitor": "Monitor de datos",
}
READS = (
    "/site/api/options", "/site/api/site-manifest", "/site/api/lugares",
    "/site/api/records?kind=guide&island=tenerife&resource=history",
    "/site/api/records?kind=calendar&island=tenerife&resource=2026-11",
    "/site/api/noticias/options", "/site/api/noticias/sources", "/site/api/noticias/queue",
    "/site/api/media?island=tenerife", "/site/api/database/tables",
    "/site/api/coverage", "/site/api/analytics/options", "/site/api/analytics/series",
    "/site/api/analytics/passengers", "/api/v1/content", "/api/v1/events/sources",
    "/api/v1/photos", "/api/v1/photos/folders", "/api/studio/database/collections",
    "/api/studio/social/drafts",
)


def verify():
    checks = 0
    with httpx.Client(base_url=BASE, trust_env=False, timeout=15, follow_redirects=True) as client:
        def run(path, *, expected=200, method="GET", **kwargs):
            nonlocal checks
            response = client.request(method, path, **kwargs)
            if response.status_code != expected:
                raise RuntimeError(f"{method} {path}: {response.status_code} (expected {expected})")
            checks += 1
            return response

        run("/health/ready")
        run("/site/api/options", expected=401)
        run("/auth/login", method="POST", json={"token": os.environ["EDITOR_TOKEN"]})
        if "cc_local_studio_session" not in client.cookies:
            raise RuntimeError("Full local Studio session is missing")
        for path, marker in PAGES.items():
            if marker not in run(path).text:
                raise RuntimeError(f"{path}: missing UI section {marker}")
        for path in READS:
            run(path).json()
        for asset in ("studio.js", "monitor-navigation.js", "data-monitor.js",
                      "social-logo.png", "social-ai-decor.jpg"):
            run("/site/assets/" + asset)
        monitor = run("/site/api/data-monitor", expected=200 if os.getenv("CC_LOCAL_6G") == "1" else 503)
        if monitor.status_code == 200:
            data = monitor.json()
            item = next(iter(data["items"]))
            run("/site/api/data-monitor/capacity").json()
            run("/site/api/data-monitor/jobs/" + quote(item.get("job_id") or item["id"], safe="")).json()
        run("/site/api/data-monitor/jobs/test/requests", method="POST", expected=403,
            json={"idempotency_key": "read-only-verification"})
        if run("/health").json()["storage_backend"] != "postgres":
            raise RuntimeError("Studio must use local PostgreSQL")
    print(f"Full Studio verification: {checks} HTTP checks passed")


if __name__ == "__main__":
    verify()
