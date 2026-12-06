import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import { expect, test } from "vitest";
import { seed } from "../db/seed";
import { getAccess } from "./access";

test("resolves ownership and explicit shares without exposing other documents", async () => {
  const client = createClient({ url: ":memory:" });
  const db = drizzle(client);
  try {
    await migrate(db, { migrationsFolder: "drizzle" });
    await seed(db);
    expect(await getAccess("alice", "project-brief", db)).toBe("owner");
    expect(await getAccess("bob", "project-brief", db)).toBe("editor");
    expect(await getAccess("carol", "team-handbook", db)).toBe("viewer");
    expect(await getAccess("bob", "team-handbook", db)).toBeNull();
    expect(await getAccess("alice", "missing", db)).toBeNull();
  } finally {
    client.close();
  }
});
