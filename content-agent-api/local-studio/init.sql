-- Applied by the Postgres entrypoint only when it initializes the new named volume.
CREATE SCHEMA cc_studio_local;
CREATE TABLE cc_studio_local.identity (
    singleton boolean PRIMARY KEY CHECK (singleton),
    profile text NOT NULL
);
INSERT INTO cc_studio_local.identity VALUES (true, 'cc-studio-local');
CREATE TABLE cc_studio_local.migrations (name text PRIMARY KEY);
