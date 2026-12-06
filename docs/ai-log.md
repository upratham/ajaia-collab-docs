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

## Checkpoint 2 — Documents CRUD

Codex implemented the owned and shared dashboard lists, document pages, and CRUD endpoints.
Access checks moved into the shared module at this checkpoint because shared demo documents already require role enforcement.
Typecheck, lint, and both SQLite tests passed, including owner, editor, viewer, absent share, and missing document cases.
Live HTTP checks verified dashboard HTML, default title, rename, content persistence on reopen, deletion, and permission responses using all three accounts.
The browser host was unavailable, so dashboard clicks and native rename/delete dialogs were not exercised.

## Checkpoint 3 — Editor

Codex added the Tiptap formatting toolbar, editable title, save status, retry action, and autosave.
The dashboard link waits for pending saves. StarterKit’s bundled underline was disabled to avoid registering the explicit underline extension twice.
Typecheck, lint, and all four Vitest tests passed. Two autosave tests cover debounce, write ordering, and retry.
The interactive browser host was unavailable. A separate automated headless Chrome test exercised every toolbar control, reloaded a formatted document, retried a failed save, and returned to the dashboard with a pending title edit.

## Checkpoint 4 — Sharing

Codex added an owner-only share dialog and routes that list, grant, update, and remove access.
The routes reuse the existing access resolver and write role changes in the authorization transaction.
Typecheck, lint, and all eight tests passed, including four sharing route tests backed by temporary SQLite.
A headless Chrome check used separate Alice and Bob sessions to verify editor access, downgrade to read-only, removal, and the recipient dashboard. It also captured the share dialog screenshot.

## Checkpoint 5 · Import

Added a dashboard file picker and an authenticated multipart route for plain text, Markdown, and Word documents.
Escaped plain text before sanitizing so text such as `<example>` survives import. Word conversion skips image data.
Typecheck, lint, and all 15 tests passed. Route tests checked stored content and confirmed that rejected uploads created no rows in temporary SQLite.
In Chrome, imported all three formats as Alice, edited each body, reloaded after autosave, and found each title on the dashboard. Checked the signed-out response and unsupported-file message, captured the import screenshot, and removed the verification documents.

## Checkpoint 6 · Tests and hardening

Added document route tests against temporary SQLite for session checks, invalid titles and JSON, permissions, sanitized edits, and share deletion.
Rejected null characters in titles at the API boundary. Updated the editor to show the server’s reason for a failed save and added a dashboard link on the unavailable-document page.
Typecheck, lint, and all 23 tests passed.
In Chrome, Alice downgraded Carol while Carol’s document was open. The edit was rejected, the previous content stayed intact, and retry saved the pending edit after Alice restored access. Verified the edit after reload, the empty owned list, and dashboard navigation after revocation.

## Checkpoint 7 · Deploy and docs

Wrote the submission and AI workflow notes, updated the deployment instructions, and captured five screenshots from the local production build.
Typecheck, lint, and all 23 Vitest tests passed. The local production build passed with Webpack after Turbopack could not bind its CSS worker port.
In Chrome against the production build with fresh SQLite data, verified all three demo logins, Bob’s owned and shared lists, Carol’s viewer mode, formatting after reload, and Alice granting Bob access.
Migrated and seeded a dedicated Turso database. Vercel built and published the app with Turbopack. Chrome verified all three demo logins, sharing, formatted saves, and all three imports on the public URL.
After a fresh production deployment, Bob could still read the formatted test document as a viewer. Removed the test document after checking it.

### Editor page restyle

Codex restyled the editor shell, grouped the existing formatting controls, and added a decorative bot icon.
Formatting states still use Tiptap's selection checks. The existing save and sharing handlers were retained.
Lint, typecheck, and 23 tests passed. The production build passed with webpack after Turbopack's CSS worker could not bind a local port.
Chrome screenshots at 1440, 1024, and 390 px confirmed the 16 px status gap, 8 px button spacing, 48 px bottom margin, and no horizontal page overflow.

## Checkpoint 8 — Markdown export

Codex added a Markdown download to the editable and read-only document views.
Export reads the current editor body so a pending or failed save cannot leave recent edits out of the download.
Typecheck, lint, and all 24 tests passed. Local Chrome downloads passed for Alice, Bob, and Carol, including a pending edit with the save request intercepted.
