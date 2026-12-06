import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { migrate } from "drizzle-orm/libsql/migrator";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { users, documents } from "../../../../db/schema";

vi.mock("../../../../lib/session", () => ({ currentUser: async () => ({ id: "alice" }) }));
let directory: string;
let post: typeof import("./route").POST;
let database: typeof import("../../../../db/client");

beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), "ajaia-import-"));
  vi.stubEnv("DATABASE_URL", "file:" + join(directory, "import.db"));
  database = await import("../../../../db/client");
  await migrate(database.db, { migrationsFolder: "drizzle" });
  await database.db.insert(users).values({ id: "alice", email: "alice@example.com", name: "Alice", passwordHash: "unused" });
  ({ POST: post } = await import("./route"));
});

afterAll(async () => {
  database.client.close();
  vi.unstubAllEnvs();
  await rm(directory, { recursive: true, force: true });
});

function upload(name: string, contents: string) {
  const body = new FormData();
  body.set("file", new File([contents], name));
  return post(new Request("http://localhost/api/documents/import", { method: "POST", body }));
}

test.each([
  ["notes.pdf", "unsupported", 400],
  ["large.md", "x".repeat(2 * 1024 * 1024 + 1), 413],
  ["bad.docx", "not a zip", 400],
  ["broken.docx", "PK damaged archive", 400],
  ["empty.md", "<script>removed()</script>", 400],
])("rejects %s without creating a document", async (name, contents, status) => {
  const before = await database.db.$count(documents);
  const response = await upload(name, contents);
  expect(response.status).toBe(status);
  expect(await response.json()).toEqual({ error: expect.any(String) });
  expect(await database.db.$count(documents)).toBe(before);
});

test.each([
  ["Notes.TXT", "A & B\r\n<em>literal</em>", "<p>A &amp; B<br />&lt;em&gt;literal&lt;/em&gt;</p>"],
  ["Outline.md", "# Heading\n\n**bold**\n\n<script>removed()</script>", "<h1>Heading</h1>\n<p><strong>bold</strong></p>"],
])("stores editable content for %s", async (name, contents, expected) => {
  const response = await upload(name, contents);
  expect(response.status).toBe(201);
  const doc = await response.json();
  expect(doc).toMatchObject({ owner_id: "alice", title: name.split(".")[0], role: "owner" });
  expect(doc.content_html.trim()).toBe(expected);
  expect(await database.db.select().from(documents)).toContainEqual(expect.objectContaining({
    id: doc.id, ownerId: "alice", contentHtml: doc.content_html,
  }));
});
