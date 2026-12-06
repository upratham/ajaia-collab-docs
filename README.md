# ajaia-collab-docs
A lightweight, full-stack document editor for creating, formatting, importing, and sharing documents with teammates. Built for Ajaia’s AI-Native Full Stack Developer Assessment.

## Local setup

Use Node.js 24 LTS and npm. From the repository root, run:

```sh
npm ci
cp .env.example .env
# Generate a signing key and replace SESSION_SECRET in .env with the output.
openssl rand -hex 32
npm run db:migrate
npm run db:seed
npm run dev
```

Open http://localhost:3000. Sign in with a demo account to open the protected workspace. Use Sign out to switch accounts. Local data lives in `local.db`. Rerunning the seed preserves edits and sharing changes on existing documents.

## Demo data

The seed creates `alice@example.com`, `bob@example.com`, and `carol@example.com` with the demo password `team-demo-2026`. Alice owns **Project brief** (Bob can edit) and **Team handbook** (Carol can view). Bob owns **Meeting notes**.

The dashboard separates owned and shared documents. Open a title to read it, use Rename for documents you can edit, or Delete for documents you own. New document opens a blank document. Owners and editors can change the title and format the body with bold, italic, underline, three heading levels, and bulleted or numbered lists. Wait for Saved before closing the tab. If a save fails, use Retry save. Viewers see a read-only page.

Select **Import file** on the dashboard to open a `.txt`, `.md`, or `.docx` file up to 2 MB as a new editable document. The file name becomes the title. You own the imported copy.

## Checks

Run `npm run typecheck`, `npm run lint`, and `npm test`. The seed test migrates a fresh temporary SQLite database. After changing the schema, run `npm run db:generate` and inspect the generated SQL before applying it.

## Demo sharing

Sign in as Alice, open a new document, and select **Share**. Enter `bob@example.com`, choose **Editor**, and select **Grant access**. In a private browser window, sign in as Bob and open the document under **Shared with me**. In Alice’s window, change Bob to **Viewer** and refresh Bob’s page to see the read-only view. Choose **Remove** in Alice’s share dialog to revoke access.
