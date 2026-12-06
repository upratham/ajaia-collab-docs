import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { migrate } from "drizzle-orm/libsql/migrator";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { seed } from "../../../db/seed";
import { shares } from "../../../db/schema";

const { currentUser } = vi.hoisted(() => ({ currentUser: vi.fn() }));
vi.mock("../../../lib/session", () => ({ currentUser }));

let directory: string;
let database: typeof import("../../../db/client");
let collection: typeof import("./route");
let document: typeof import("./[id]/route");

beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), "ajaia-documents-"));
  vi.stubEnv("DATABASE_URL", "file:" + join(directory, "test.db"));
  database = await import("../../../db/client");
  await migrate(database.db, { migrationsFolder: "drizzle" });
  await seed(database.db);
  collection = await import("./route");
  document = await import("./[id]/route");
});

afterAll(async () => {
  database.client.close();
  vi.unstubAllEnvs();
  await rm(directory, { recursive: true, force: true });
});

beforeEach(() => currentUser.mockResolvedValue({ id: "alice" }));

const url = "http://localhost/api/documents";

function open(id: string, method: "GET" | "PATCH" | "DELETE", body?: string) {
  return document[method](new Request(url + "/" + id, { method, body }), { params: Promise.resolve({ id }) });
}

async function expectError(response: Response, status: number) {
  expect(response.status).toBe(status);
  expect(await response.json()).toEqual({ error: expect.any(String) });
}

test("requires a session before processing document requests", async () => {
  currentUser.mockResolvedValue(null);
  await expectError(await collection.GET(), 401);
  await expectError(await collection.POST(new Request(url, { method: "POST", body: "{" })), 401);
  await expectError(await open("project-brief", "PATCH", "{"), 401);
});

test.each(["{", "null", '{"title":"  "}', JSON.stringify({ title: "\0name" }), JSON.stringify({ title: "a".repeat(201) })])(
  "rejects invalid create and update input %s", async body => {
    await expectError(await collection.POST(new Request(url, { method: "POST", body })), 400);
    await expectError(await open("project-brief", "PATCH", body), 400);
  },
);

test("enforces viewer and editor permissions and hides inaccessible documents", async () => {
  currentUser.mockResolvedValue({ id: "carol" });
  expect(await (await open("team-handbook", "GET")).json()).toMatchObject({ role: "viewer" });
  await expectError(await open("team-handbook", "PATCH", '{"title":"Changed"}'), 403);
  await expectError(await open("project-brief", "GET"), 404);
  currentUser.mockResolvedValue({ id: "bob" });
  await expectError(await open("project-brief", "DELETE"), 403);
  const saved = await open("project-brief", "PATCH", JSON.stringify({
    title: " Edited ", content_html: "<p><strong>Text</strong></p><script>removed()</script>",
  }));
  expect(saved.status).toBe(200);
  expect(await (await open("project-brief", "GET")).json()).toMatchObject({
    title: "Edited", content_html: "<p><strong>Text</strong></p>", role: "editor",
  });
});

test("deleting an owned document removes its shares and recipient listing", async () => {
  const created = await collection.POST(new Request(url, { method: "POST" }));
  expect(created.status).toBe(201);
  const doc = await created.json();
  expect(doc).toMatchObject({ owner_id: "alice", title: "Untitled document" });
  await database.db.insert(shares).values({ documentId: doc.id, userId: "bob", role: "viewer" });
  currentUser.mockResolvedValue({ id: "bob" });
  expect((await (await collection.GET()).json()).shared).toContainEqual(expect.objectContaining({ id: doc.id, role: "viewer" }));
  currentUser.mockResolvedValue({ id: "alice" });
  expect((await open(doc.id, "DELETE")).status).toBe(200);
  expect(await database.db.$count(shares, eq(shares.documentId, doc.id))).toBe(0);
  currentUser.mockResolvedValue({ id: "bob" });
  expect((await (await collection.GET()).json()).shared).not.toContainEqual(expect.objectContaining({ id: doc.id }));
  await expectError(await open(doc.id, "GET"), 404);
});
