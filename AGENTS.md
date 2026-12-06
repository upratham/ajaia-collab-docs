# AGENTS.md

Instructions for coding agents building this project. Read the whole file before writing code. Follow it over any default habit.

## 1. Project

Build a lightweight collaborative document editor inspired by Google Docs, as a small full stack app. It is an internal productivity tool for teams working on shared documents.

The goal is the strongest working slice inside a 4-6 hour timebox, not a Google Docs clone. Depth in a few areas beats shallow coverage everywhere. If time runs out, stop and ship what works.

Core capabilities (all required):

1. **Create and edit documents**: create, rename, edit in the browser, save, reopen. Rich text: bold, italic, underline, headings, bulleted lists, numbered lists.
2. **File upload**: upload a `.txt`, `.md`, or `.docx` file and turn it into a new editable document. State the supported types in the UI and the README.
3. **Sharing**: a document has an owner. The owner can grant another user access. The UI clearly separates "My documents" from "Shared with me".
4. **Persistence**: documents, formatting, and shares survive a refresh and a redeploy.
5. **Engineering quality**: setup instructions, a live deployment, basic validation and error handling, at least one meaningful automated test, a short architecture note.

Out of scope unless every checkpoint is done and time remains: real-time collaboration, comments, version history, PDF export, email invites, registration, password reset, images, tables. Do not start any of these on your own. The one optional stretch item allowed is Markdown export (section 12).

## 2. Stack (decided, do not re-debate)

- **Framework**: Next.js (App Router) with TypeScript, one repo, one deployable. Route handlers serve the API.
- **Editor**: Tiptap (`@tiptap/react`, `@tiptap/starter-kit`, underline extension). StarterKit already covers bold, italic, headings, bullet list, ordered list.
- **Database**: SQLite-compatible via `@libsql/client` with Drizzle ORM. Local dev uses a file (`file:./local.db`). Production uses Turso (free tier). One dialect everywhere.
- **Auth**: seeded users, email and password, `bcryptjs` for hashing, signed session cookie via `jose`. No third-party auth service.
- **Validation**: `zod` at API boundaries.
- **Import**: `mammoth` for `.docx` to HTML, `marked` for `.md` to HTML, plain wrap for `.txt`.
- **Sanitizing**: `sanitize-html` on any HTML that enters storage.
- **Styling**: Tailwind CSS. Keep the UI plain and clean.
- **Tests**: Vitest.
- **Deploy**: Vercel (app) plus Turso (database). Reviewers must not need to pay for or sign up for anything.

Install the latest stable version of each package with the package manager. Do not invent package names or APIs. If unsure how a library works, read its docs or its installed types before writing code.

## 3. Data model

```
users(id, email unique, name, password_hash, created_at)
documents(id, owner_id -> users, title, content_html, created_at, updated_at)
document_shares(document_id -> documents, user_id -> users, role 'editor'|'viewer', created_at)
  primary key (document_id, user_id)
```

- `content_html` stores sanitized HTML produced by Tiptap. This keeps formatting intact on reload and makes import simple.
- Delete a document: cascade its shares.
- Titles are trimmed, 1 to 200 characters. Default title for a new document is "Untitled document".
- Concurrent edits are last-write-wins. Say so in the architecture note. Do not build conflict handling.

## 4. Access rules

Put all access logic in one module (`lib/access.ts`) with one function, for example `getAccess(userId, docId)` returning `'owner' | 'editor' | 'viewer' | null`. Every document route calls it. No route re-implements permission checks.

| Action | Owner | Editor | Viewer |
|---|---|---|---|
| Open and read | yes | yes | yes |
| Edit content | yes | yes | no |
| Rename | yes | yes | no |
| Share, change role, remove access | yes | no | no |
| Delete | yes | no | no |

- No access returns 404, not 403, so document existence is not leaked.
- Insufficient role on an existing, visible document returns 403.
- Sharing is by the recipient's email, and the recipient must be an existing user. Unknown email returns a clear error. Sharing with yourself or the owner is rejected. Sharing again updates the role.
- The editor UI switches to read-only for viewers.

## 5. API

REST under `/api`. JSON in, JSON out. Consistent error shape: `{ "error": "message" }` with the right status code.

```
POST   /api/auth/login
POST   /api/auth/logout
GET    /api/me
GET    /api/documents                      -> { owned: [...], shared: [...] }
POST   /api/documents                      -> create
GET    /api/documents/:id                  -> document plus caller's role
PATCH  /api/documents/:id                  -> title and/or content_html
DELETE /api/documents/:id
GET    /api/documents/:id/shares
POST   /api/documents/:id/shares           -> { email, role }
DELETE /api/documents/:id/shares/:userId
POST   /api/documents/import               -> multipart upload, returns the new document
```

## 6. Pages

- `/login`: email and password. Show the seeded demo accounts in a small hint box so reviewers can sign in fast.
- `/`: dashboard with two sections, "My documents" and "Shared with me". Shared items show the owner's name and the caller's role. Buttons: New document, Import file.
- `/docs/[id]`: editor page. Editable title at the top, toolbar (bold, italic, underline, heading levels, bullet list, numbered list), autosave with a visible status ("Saving...", "Saved", "Save failed"), Share button for owners, read-only banner for viewers.

Autosave: debounce about 800 ms after the last change. Also flush on blur and before unload. Keep it simple.

## 7. File import

- Accepted: `.txt`, `.md`, `.docx`. Max size 2 MB. Reject everything else with a clear message.
- Validate extension and size before parsing. For `.docx`, also confirm it is a zip (starts with `PK`).
- Convert to HTML, sanitize, create a new document owned by the caller. Title comes from the file name without the extension.
- If parsing fails, return a readable error. Do not create a half-empty document.
- Do not store the original upload. The product behavior is "import into a new document".

## 8. Seed data

A seed script creates three users and a few documents so sharing can be demonstrated immediately:

- `alice@example.com`, `bob@example.com`, `carol@example.com`, one shared demo password documented in the README.
- Alice owns two documents. One is shared with Bob as editor, one with Carol as viewer. Bob owns one document.
- The seed script is idempotent and safe to run on the production database.

## 9. Code style: write like a human engineer

The code should read like a competent developer wrote it by hand in one sitting.

**No defensive coding.** Validate at the edges only: request bodies, uploaded files, login, permission checks. Inside the app, trust your own types and your own functions.

- Do not wrap everything in try/catch. Catch an error only where you can do something useful with it: turn it into an HTTP response, or show it in the UI.
- Do not add null and undefined checks for values the types already guarantee.
- Do not add fallbacks, retries, or "just in case" branches for situations that cannot happen.
- Do not validate the same thing twice in different layers.
- Let unexpected errors surface instead of swallowing them.

**Keep it simple and small.**

- Write the plainest thing that works. No abstraction until the same code appears three times.
- No generic utilities, factories, or wrapper classes for one use. No feature flags, no config for things that never change.
- Short functions and small files, named for what they do. Plain names, no `handleDataProcessingOperation`.
- No dead code, no commented-out code, no placeholder TODOs, no unused exports, no stray `console.log`.

**Comments and text.**

- Comment only to explain why, never what. Most code needs none.
- No section banners, no step-by-step narration comments, no JSDoc on every function, no emoji in code, commits, or docs.
- UI copy is short and plain. Error messages say what went wrong and what to do.

**Types.** TypeScript strict mode. Avoid `any`. Share types between client and server instead of duplicating them.

**Do not add features nobody asked for.** If something seems missing from the spec, ask.

## 10. Checkpoints

Work in order. Do not start a checkpoint before the previous one is done and committed.

| # | Checkpoint | Done when |
|---|---|---|
| 0 | Scaffold | Next.js, TypeScript strict, Tailwind, Drizzle schema, migrations, seed script, `.env.example`, `.gitignore`, app boots locally |
| 1 | Auth | Login and logout work with seeded users, session cookie, `/api/me`, protected routes redirect to `/login` |
| 2 | Documents CRUD | Create, list (owned and shared sections), open, rename, delete via API and dashboard |
| 3 | Editor | Tiptap editor with the required formatting, editable title, autosave with status, content survives refresh |
| 4 | Sharing | `access.ts` in place and used everywhere, share dialog, role handling, shared documents appear for the recipient, viewer is read-only |
| 5 | Import | `.txt`, `.md`, `.docx` import creates an editable document, supported types shown in the UI, errors handled |
| 6 | Tests and hardening | Tests pass, validation and error responses consistent, empty and error states in the UI, lint and typecheck clean |
| 7 | Deploy and docs | Live URL working with seeded accounts, README, architecture note, AI workflow note, SUBMISSION.md |

If a checkpoint runs long, cut scope in this order: Markdown export, role selection UI (default to editor), polish on empty states, then the `.docx` import. Never cut: persistence, the access rules, the test, or the deployment.

At the end of each checkpoint, before asking to commit:

1. Run typecheck, lint, and tests. All must pass.
2. Run the app and exercise what was built by hand. State what you actually ran.
3. Append an entry to `docs/ai-log.md` (section 13).
4. Send the checkpoint report (section 11).

## 11. Git rules (strict)

**Never commit or push without the user's explicit permission.** Permission is per checkpoint. An earlier "yes" does not cover later checkpoints.

At each checkpoint, stop and report in this shape, then wait:

```
Checkpoint N: <name> done
- What changed: <1-3 lines>
- Verified: <what you ran and saw>
- Cut or deferred: <anything, or "nothing">
- Proposed commit: "<message>"
Commit and push?
```

When the user says yes, commit and push that checkpoint right away, then report the commit hash and move on. One checkpoint, one commit, one push.

**Author.** Every commit is authored and committed as Prathamesh Uravane only:

```
git -c user.name="Prathamesh Uravane" -c user.email="upratham2002@gmail.com" \
  commit --author="Prathamesh Uravane <upratham2002@gmail.com>" -m "<message>"
```

- No `Co-authored-by` trailers. No "Generated with" or tool signatures in messages. No other author or committer identity, ever.
- Do not change global git config.

**Messages.** Short, lowercase, imperative, 4 words max. Examples: `scaffold project`, `add auth`, `add editor`, `add sharing`.

**Pushing.**

- Push to `origin` on the current branch (`main`). Do not create other branches unless asked.
- No force push, no history rewriting after a push, no `--no-verify`.
- If a push fails, report the exact error and ask. Do not work around it.

**Never commit:** `.env` or any secret, database files (`*.db`), `node_modules`, `.next`, uploaded files, build output. Check `git status` before every commit and stage files explicitly, not with `git add -A` blindly.

## 12. Optional stretch

Only after checkpoint 7 is committed and the user says to continue: Markdown export of a document (download as `.md`). Treat it as its own checkpoint (8) with the same rules. Nothing else.

## 13. Documentation deliverables

Write these as the work progresses, not at the end.

- `README.md`: what the app is, supported file types for import, seeded accounts and the demo password, local setup and run commands, how to run tests, the live URL, how to demo sharing in under a minute, what works, what is incomplete, and what to build next with another 2-4 hours.
- `docs/ARCHITECTURE.md`: short. Stack choices and why, data model, access model, how autosave and import work, known limits (last-write-wins, HTML storage), and what was deliberately deprioritized and why.
- `docs/AI_WORKFLOW.md`: written from `docs/ai-log.md`. Which AI tools were used, where they sped up the work, what AI output was changed or rejected, how correctness, UX, and reliability were verified.
- `docs/ai-log.md`: running log. After each checkpoint, add 3-6 plain lines: what the AI produced, what was changed or rejected and why, how it was verified. Record only what actually happened. Do not invent entries.
- `SUBMISSION.md`: exact list of what is included (source, README, architecture note, AI workflow note, live URL, test accounts, screenshots), plus a status section: what works, what is incomplete, what comes next.
- `docs/screenshots/`: screenshots of login, dashboard with both sections, editor, share dialog, and import.

## 14. Testing

Minimum, and keep it meaningful:

- Unit tests for `getAccess` covering owner, editor, viewer, and no access.
- Tests for the share route: unknown email, sharing with self, role update, non-owner attempt.
- Tests for import validation: wrong extension, oversized file, valid `.txt` and `.md`.
- Use an in-memory or temporary SQLite database. Do not mock the database.

Do not write tests that only assert a mock was called.

## 15. Security basics (required, keep light)

- Passwords hashed with bcrypt. Session cookie is `httpOnly`, `sameSite=lax`, `secure` in production, signed with `SESSION_SECRET`.
- Sanitize all HTML before storing, and render only sanitized HTML.
- Secrets live in environment variables. Only `.env.example` is committed, with placeholder values.
- Every API route checks the session first, then access.

## 16. Working agreement

- Ask before making a decision that changes scope, stack, or the data model. Otherwise decide, note it, and keep going.
- Do not run deploy commands, create cloud accounts, or touch production data without the user doing the login or giving the go-ahead. Give exact steps when the user needs to do something.
- Do not install packages you do not use.
- Keep each turn focused on the current checkpoint.
- If something in this file conflicts with what the user says in chat, the user wins. Say what you changed.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
