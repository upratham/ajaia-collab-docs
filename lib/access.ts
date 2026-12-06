import { and, eq } from "drizzle-orm";
import { db } from "../db/client";
import { documents, shares } from "../db/schema";

export async function getAccess(userId: string, docId: string, connection: Pick<typeof db, "select"> = db) {
  const [row] = await connection.select({ ownerId: documents.ownerId, role: shares.role })
    .from(documents).leftJoin(shares, and(eq(shares.documentId, documents.id), eq(shares.userId, userId)))
    .where(eq(documents.id, docId));
  if (row?.ownerId === userId) return "owner" as const;
  return row?.role ?? null;
}

export type Role = NonNullable<Awaited<ReturnType<typeof getAccess>>>;

export function canEdit(role: Role) {
  return role === "owner" || role === "editor";
}

export function canManage(role: Role) {
  return role === "owner";
}
