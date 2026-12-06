import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { migrate } from "drizzle-orm/libsql/migrator";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { seed } from "../../../../../db/seed";

const { currentUser } = vi.hoisted(() => ({ currentUser: vi.fn() }));
vi.mock("../../../../../lib/session", () => ({ currentUser }));

const context = { params: Promise.resolve({ id: "project-brief" }) };
let directory: string;
let routes: typeof import("./route");
let remove: typeof import("./[userId]/route").DELETE;

beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), "ajaia-shares-"));
  vi.stubEnv("DATABASE_URL", "file:" + join(directory, "shares.db"));
  const { db } = await import("../../../../../db/client");
  await migrate(db, { migrationsFolder: "drizzle" });
  await seed(db);
  routes = await import("./route");
  ({ DELETE: remove } = await import("./[userId]/route"));
});

afterAll(async () => {
  (await import("../../../../../db/client")).client.close();
  vi.unstubAllEnvs();
  await rm(directory, { recursive: true, force: true });
});

beforeEach(() => currentUser.mockResolvedValue({ id: "alice" }));

function grant(email: string, role = "editor") {
  return routes.POST(new Request("http://localhost", { method: "POST", body: JSON.stringify({ email, role }) }), context);
}

test("reports an unknown recipient", async () => {
  const response = await grant("absent@example.com");
  expect(response.status).toBe(404);
  expect(await response.json()).toEqual({ error: "No account uses that email address." });
});

test("rejects sharing with the owner", async () => {
  expect((await grant(" Alice@example.com ")).status).toBe(400);
});

test("updates a recipient in place and removes access", async () => {
  expect((await grant("carol@example.com")).status).toBe(200);
  expect((await grant("Carol@example.com", "viewer")).status).toBe(200);
  const listed = await routes.GET(new Request("http://localhost"), context);
  const people = (await listed.json()).shares;
  expect(people).toHaveLength(2);
  expect(people).toContainEqual(expect.objectContaining({ userId: "carol", role: "viewer" }));
  const result = await remove(new Request("http://localhost", { method: "DELETE" }), {
    params: Promise.resolve({ id: "project-brief", userId: "carol" }),
  });
  expect((await result.json()).shares).toEqual([expect.objectContaining({ userId: "bob" })]);
});

test("denies non-owners, hides inaccessible documents, and requires a session", async () => {
  currentUser.mockResolvedValue({ id: "bob" });
  expect((await grant("carol@example.com")).status).toBe(403);
  currentUser.mockResolvedValue({ id: "carol" });
  expect((await grant("carol@example.com")).status).toBe(404);
  currentUser.mockResolvedValue(null);
  expect((await grant("carol@example.com")).status).toBe(401);
});
