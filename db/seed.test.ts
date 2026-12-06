import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createClient } from "@libsql/client";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import { expect, test } from "vitest";
import { documents, shares, users } from "./schema";
import { seed } from "./seed";

test("reseeding preserves edits, passwords and revoked access", async () => {
  const dir = await mkdtemp(join(tmpdir(), "ajaia-seed-"));
  const client = createClient({ url: "file:" + join(dir, "test.db") });
  const db = drizzle(client);
  try {
    await migrate(db, { migrationsFolder: "drizzle" });
    await seed(db);
    const accounts = await db.select().from(users);
    expect(accounts).toHaveLength(3);
    expect(await bcrypt.compare("team-demo-2026", accounts[0].passwordHash)).toBe(true);
    expect(await db.select().from(shares)).toEqual(expect.arrayContaining([
      expect.objectContaining({ documentId: "project-brief", userId: "bob", role: "editor" }),
      expect.objectContaining({ documentId: "team-handbook", userId: "carol", role: "viewer" }),
    ]));

    await db.update(documents).set({ title: "Revised brief" }).where(eq(documents.id, "project-brief"));
    await db.delete(shares).where(eq(shares.userId, "bob"));
    await seed(db);

    expect(await db.select().from(users)).toEqual(accounts);
    const docs = await db.select().from(documents);
    expect(docs).toHaveLength(3);
    expect(docs.find((doc) => doc.id === "project-brief")?.title).toBe("Revised brief");
    expect(await db.select().from(shares)).toHaveLength(1);
    await db.delete(documents).where(eq(documents.id, "team-handbook"));
    expect(await db.select().from(shares)).toHaveLength(0);
  } finally {
    client.close();
    await rm(dir, { recursive: true, force: true });
  }
});
