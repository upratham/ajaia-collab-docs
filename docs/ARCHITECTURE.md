# Architecture

Next.js App Router keeps the browser UI and future API routes in one TypeScript app. Drizzle defines the SQLite schema and generates versioned SQL migrations. The libSQL client opens a local file during development and can connect to Turso using the same schema.

Each document belongs to one user. A share links one document to one recipient and records an editor or viewer role. The composite primary key permits one role per recipient and document. Deleting a document cascades to its shares.

Documents store sanitized HTML so formatting can survive a reload. Concurrent edits will use last-write-wins. Real-time coediting and version history are outside the initial scope.

Login checks a bcrypt password hash and issues a seven-day HS256 session token in an HTTP-only, SameSite=Lax cookie. Production also sets Secure. Protected pages and API handlers verify the signature and expiry, then load the user from SQLite. Logout clears the browser cookie.

The dashboard and list API share a query for owned and explicitly shared documents. Individual reads, updates, and deletes resolve access through `lib/access.ts` within the same transaction as the operation. Requests for inaccessible documents return 404. A viewer attempting to rename or an editor attempting to delete receives 403.

The Tiptap editor sends changed title and body fields to the document PATCH endpoint after 800 ms without input. Saves from one tab run in order. Failed requests retain local changes for retry. Leaving an input flushes pending edits, and the dashboard link waits for the save. Closing the tab attempts a final flush and requests a browser warning if edits are outstanding. Delivery during tab closure is best-effort, especially for large documents.

The import route checks the session, file extension, size, title, and Word archive signature before conversion. It escapes plain text, parses Markdown with Marked, and converts Word documents with Mammoth. Only sanitized HTML and document metadata are stored.
