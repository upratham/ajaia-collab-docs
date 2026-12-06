import { client, db } from "../db/client";
import { seed } from "../db/seed";

try {
  await seed(db);
} finally {
  client.close();
}
