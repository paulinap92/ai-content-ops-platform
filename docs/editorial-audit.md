# Editorial audit (draft implementation)

The private design.cc_editorial_audit_events table is created using the existing Studio-only schema initialization. Existing entries have no audit until explicitly marked. Audit events do not publish, approve, or change visibility. The shared editor login has no individual identities; the actor is a declared name, not a verified account.

The universal Studio editor supports news, guide, explore (places/routes), calendar and live points. Draft saves and restores invalidate the previous audit when the normalized content changes. Publication alone does not reset audit and the ledger follows canonical key changes. Changes in publication/visibility bookkeeping are excluded from the fingerprint. Direct external changes are not intercepted; the effective status is derived from the content fingerprint on read. History shows the latest 100 events. The legacy native Lugares revision API and external import paths need additional integration and testing before release.

No deployment or production migration is authorized by this branch. Run the existing isolated SQL/UI suite and the editorial audit regression tests before considering merge.
