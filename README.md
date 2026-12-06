# ajaia-collab-docs
A lightweight, full-stack document editor for creating, formatting, importing, and sharing documents with teammates. Built for Ajaia’s AI-Native Full Stack Developer Assessment.

## Local setup

Use Node.js 24 LTS and npm. From the repository root, run:

```sh
npm ci
cp .env.example .env
npm run db:migrate
npm run db:seed
npm run dev
```

Open http://localhost:3000. The scaffold currently displays the workspace landing page. Local data lives in `local.db`. Rerunning the seed preserves edits and sharing changes on existing documents.

## Demo data

The seed creates `alice@example.com`, `bob@example.com`, and `carol@example.com` with the demo password `team-demo-2026`. Alice owns **Project brief** (Bob can edit) and **Team handbook** (Carol can view). Bob owns **Meeting notes**.

Login, document editing, sharing controls, and import are scheduled for later checkpoints. Planned import types are `.txt`, `.md`, and `.docx`.

## Checks

Run `npm run typecheck`, `npm run lint`, and `npm test`. The seed test migrates a fresh temporary SQLite database. After changing the schema, run `npm run db:generate` and inspect the generated SQL before applying it.
