"""Guard and initialize the dedicated full Studio database before loading app.py."""

import os
from datetime import UTC, datetime
from pathlib import Path
from uuid import NAMESPACE_URL, uuid5

import psycopg
from sqlalchemy import Column, ForeignKey, Table, Uuid, create_engine, text
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.engine import make_url


DATABASE = "canarias_studio_local"
DB_USER = "cc_studio"
DB_HOST = "studio-db"
PROFILE = "cc-studio-local"
ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / "local-studio"
LUGARES_SQL = ROOT / "tests" / "fixtures" / "lugares"


def local_database_url():
    editor = os.environ.get("EDITOR_DATABASE_URL", "")
    site = os.environ.get("SITE_DATABASE_URL", "")
    if os.environ.get("CC_STUDIO_LOCAL") != "1" or editor != site or not editor:
        raise RuntimeError("Full local Studio requires the same dedicated editor and site database")
    url = make_url(editor)
    if (
        url.drivername != "postgresql" or url.database != DATABASE or url.username != DB_USER
        or url.host not in (DB_HOST, "127.0.0.1") or not url.password
        or url.port is None or url.query or os.environ.get("EDITOR_STORAGE") != "postgres"
    ):
        raise RuntimeError("Refusing a database outside the full local Studio profile")
    return url


def seed_islands(connection, provinces):
    from canarias_site.models.design_db import Entity, Island
    from canarias_site.utils.islands import VALID_ISLANDS

    now = datetime.now(UTC)
    province = uuid5(NAMESPACE_URL, f"{PROFILE}/province")

    def entity(identifier, kind, slug, name):
        connection.execute(insert(Entity).values(
            id=identifier, entity_type=kind, slug=slug, canonical_name=name,
            lifecycle_status="active", created_at=now, updated_at=now,
        ).on_conflict_do_nothing())

    entity(province, "province", "studio-local", "Provincia de pruebas")
    connection.execute(insert(provinces).values(entity_id=province).on_conflict_do_nothing())
    for slug in VALID_ISLANDS:
        identifier = uuid5(NAMESPACE_URL, f"{PROFILE}/{slug}")
        entity(identifier, "island", slug, slug.replace("-", " ").title())
        connection.execute(insert(Island).values(
            entity_id=identifier, province_id=province, has_own_administration=slug != "la-graciosa",
        ).on_conflict_do_nothing())


def bootstrap():
    from canarias_site.db.base import Base
    from canarias_site.models import design_db, studio  # noqa: F401 - register ORM tables

    url = local_database_url()
    plain_url = url.render_as_string(hide_password=False)
    with psycopg.connect(plain_url, connect_timeout=5) as marker:
        if marker.execute("""
            SELECT current_database(), current_user, profile
            FROM cc_studio_local.identity WHERE singleton
        """).fetchone() != (DATABASE, DB_USER, PROFILE):
            raise RuntimeError("Full local Studio database marker does not match")
    if "design.provinces" not in Base.metadata.tables:
        Table("provinces", Base.metadata,
              Column("entity_id", Uuid, ForeignKey("design.entities.id"), primary_key=True),
              schema="design")
    engine = create_engine(url.set(drivername="postgresql+psycopg"))
    try:
        with engine.begin() as connection:
            connection.execute(text("SELECT pg_advisory_xact_lock(192744, 4)"))
            connection.execute(text("CREATE EXTENSION IF NOT EXISTS postgis"))
            connection.execute(text("CREATE SCHEMA IF NOT EXISTS design"))
            Base.metadata.create_all(connection)
            seed_islands(connection, Base.metadata.tables["design.provinces"])
            for name, filename in (("lugares-review", "b1_up.sql"),
                                   ("lugares-publication", "publication_up.sql")):
                applied = connection.execute(text("""
                    SELECT 1 FROM cc_studio_local.migrations WHERE name=:name
                """), {"name": name}).scalar()
                if not applied:
                    # The original migration's statements are applied in this transaction.
                    raw = (LUGARES_SQL / filename).read_text(encoding="utf-8")
                    statements = "\n".join(line for line in raw.splitlines()
                                           if line.strip() not in {"BEGIN;", "COMMIT;"})
                    connection.exec_driver_sql(statements)
                    connection.execute(text("""
                        INSERT INTO cc_studio_local.migrations (name) VALUES (:name)
                    """), {"name": name})
    finally:
        engine.dispose()


def create_app():
    bootstrap()
    from app import app
    return app
