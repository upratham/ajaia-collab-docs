# AI workflow

I used Codex to scaffold the app, wire the API to the editor and dashboard, and turn the checkpoint requirements into tests and setup instructions. Codex also ran the Chrome checks and captured screenshots. Each checkpoint ends with a verification report and a separate approval for its Git commit and push.

I kept the access rules in one module as soon as shared documents appeared on the dashboard. I pinned TypeScript to 6.0.3 after the latest version conflicted with the lint configuration. When the editor registered underline twice, I disabled StarterKit’s copy and kept the explicit extension. During hardening, I made failed saves show the API’s reason and kept the pending edit available for retry.

Vitest uses temporary SQLite databases to verify access, role changes, import validation, document updates, and repeatable seeding. Autosave tests check debounce, write order, and retry. Chrome checks covered the editing toolbar, the three import formats, viewer mode, and permission changes while a document was open. I also reloaded a formatted document after saving to verify what the app had actually stored.

The [checkpoint log](ai-log.md) records individual changes, checks, and verification gaps.

For Markdown export, Codex added a rich-text conversion test and exercised the download in Chrome with each seeded role. The editor check intercepted a save request and confirmed the downloaded file contained the unsaved edit.
