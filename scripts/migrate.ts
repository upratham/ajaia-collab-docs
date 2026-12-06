import { migrate } from "drizzle-orm/libsql/migrator";
import { client, db } from "../db/client";

try {
  await migrate(db, { migrationsFolder: "drizzle" });
} finally {
  client.close();
}
