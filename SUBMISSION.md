# Submission

- Source code, database schema and migrations, demo seed, and Vitest suite are in this repository.
- [README](README.md) covers local setup, imports, checks, and the sharing demo.
- [Architecture](docs/ARCHITECTURE.md) covers storage, access, autosave, and import.
- [AI workflow](docs/AI_WORKFLOW.md) summarizes the work recorded in the [checkpoint log](docs/ai-log.md).
- [Live demo](https://ajaia-collab-docs-seven.vercel.app) runs on Vercel with Turso.
- Demo accounts are `alice@example.com`, `bob@example.com`, and `carol@example.com`. Each uses `team-demo-2026`.
- Screenshots show [login](docs/screenshots/login.png), [dashboard](docs/screenshots/dashboard.png), [editor](docs/screenshots/editor.png), [sharing](docs/screenshots/share-dialog.png), and [import](docs/screenshots/import.png).

## Status

- Working locally and on the live demo. Create, rename, edit, reopen, and delete documents. Import `.txt`, `.md`, and `.docx` files up to 2 MB. Share with an existing user as an editor or viewer.
- Verified persistence. A formatted document and its viewer share remained available after a fresh production deployment.
- Incomplete. Markdown export, real-time coediting, comments, and revision history are outside the delivered feature set.
- Next. Add Markdown export and an automated browser smoke test that exercises sharing and import.
