# Architecture

Next.js App Router keeps the browser UI and API routes in one TypeScript app. Drizzle defines the SQLite schema and generates versioned SQL migrations. The libSQL client opens a local file during development and connects to Turso in production. Both use the same schema and migrations. Vercel deployments point to the same database so app releases preserve documents and shares.

Each document belongs to one user. A share links one document to one recipient and records an editor or viewer role. The composite primary key permits one role per recipient and document. Deleting a document cascades to its shares.

Documents store sanitized HTML so formatting can survive a reload. Concurrent edits use last-write-wins. HTML stores the current document body as a whole, which keeps import and reload simple and offers no revision history. The timebox went to reliable save, import, and role enforcement. Real-time coediting and version history were deferred.

Login checks a bcrypt password hash and issues a seven-day HS256 session token in an HTTP-only, SameSite=Lax cookie. Production also sets Secure. Protected pages and API handlers verify the signature and expiry, then load the user from SQLite. Logout clears the browser cookie.

The dashboard and list API share a query for owned and explicitly shared documents. Individual reads, updates, and deletes resolve access through `lib/access.ts` within the same transaction as the operation. Requests for inaccessible documents return 404. A viewer attempting to rename or an editor attempting to delete receives 403. The share routes allow owners to list, grant, change, and remove access by email. Viewers see a read-only document.

The Tiptap editor sends changed title and body fields to the document PATCH endpoint after 800 ms without input. Saves from one tab run in order. Failed requests retain local changes for retry. Leaving an input flushes pending edits, and the dashboard link waits for the save. Closing the tab attempts a final flush and requests a browser warning if edits are outstanding. Delivery during tab closure is best-effort, especially for large documents.

The import route checks the session, file extension, size, title, and Word archive signature before conversion. It escapes plain text, parses Markdown with Marked, and converts Word documents with Mammoth. Only sanitized HTML and document metadata are stored.

Export runs in the browser after the document has passed its existing access check. Turndown converts the current Tiptap HTML or read-only body to Markdown. The document title supplies the download filename. Export works independently of autosave.
