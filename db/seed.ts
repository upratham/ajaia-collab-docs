import bcrypt from "bcryptjs";
import type { LibSQLDatabase } from "drizzle-orm/libsql";
import sanitizeHtml from "sanitize-html";
import { documents, shares, users } from "./schema";

export async function seed(db: LibSQLDatabase) {
  const passwordHash = await bcrypt.hash("team-demo-2026", 12);

  await db.transaction(async (tx) => {
    for (const name of ["Alice", "Bob", "Carol"]) {
      const id = name.toLowerCase();
      await tx.insert(users).values({ id, name, email: id + "@example.com", passwordHash })
        .onConflictDoNothing({ target: users.id });
    }

    const examples = [
      { id: "project-brief", ownerId: "alice", title: "Project brief", body: "<h2>Project brief</h2><p>Use this document to agree on the goals for the week.</p>" },
      { id: "team-handbook", ownerId: "alice", title: "Team handbook", body: "<h2>Team handbook</h2><p>Record team agreements here.</p>" },
      { id: "meeting-notes", ownerId: "bob", title: "Meeting notes", body: "<p>Capture decisions and next steps from the team meeting.</p>" },
    ];
    for (const { body, ...document } of examples) {
      const inserted = await tx.insert(documents)
        .values({ ...document, contentHtml: sanitizeHtml(body) })
        .onConflictDoNothing({ target: documents.id }).returning({ id: documents.id });
      if (!inserted.length) continue;
      if (document.id === "project-brief") {
        await tx.insert(shares).values({ documentId: document.id, userId: "bob", role: "editor" });
      }
      if (document.id === "team-handbook") {
        await tx.insert(shares).values({ documentId: document.id, userId: "carol", role: "viewer" });
      }
    }
  });
}
