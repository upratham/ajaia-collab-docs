# AI work log

## Checkpoint 0 — Scaffold

Codex created the Next.js scaffold, SQLite schema, migration, and transactional demo seed.
The latest TypeScript conflicted with the Next.js lint config, so the project uses TypeScript 6.0.3.
Typecheck, lint, and the Vitest seed test passed. The test covers edits, revoked shares, password preservation, and cascade deletion.
Running the local seed twice left three users, three documents, and two shares.
The local landing page returned HTTP 200 with the expected heading. The browser host was unavailable for visual inspection.

## Checkpoint 1 — Auth

Codex added the sign-in form, protected workspace, session lookup, and logout route.
The local setup now requires a generated signing key because the scaffold placeholder is public.
Typecheck, lint, and the existing SQLite seed test passed.
Live HTTP checks covered all three demo accounts, cookie flags, workspace redirects, invalid credentials, and logout.
The browser host was unavailable, so the form and button interactions still need a visual check.
