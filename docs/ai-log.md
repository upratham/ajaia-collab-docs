# AI work log

## Checkpoint 0 — Scaffold

Codex created the Next.js scaffold, SQLite schema, migration, and transactional demo seed.
The latest TypeScript conflicted with the Next.js lint config, so the project uses TypeScript 6.0.3.
Typecheck, lint, and the Vitest seed test passed. The test covers edits, revoked shares, password preservation, and cascade deletion.
Running the local seed twice left three users, three documents, and two shares.
The local landing page returned HTTP 200 with the expected heading. The browser host was unavailable for visual inspection.
