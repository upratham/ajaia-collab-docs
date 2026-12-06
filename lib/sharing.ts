import { eq } from "drizzle-orm";
import { db } from "../db/client";
import { shares, users } from "../db/schema";
import { canManage, getAccess } from "./access";
import { currentUser } from "./session";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

export async function manageShares(
  docId: string, action: (tx: Transaction, ownerId: string) => Promise<Response>,
) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Please sign in." }, { status: 401 });
  return db.transaction(async tx => {
    const role = await getAccess(user.id, docId, tx);
    if (!role) return Response.json({ error: "Document not found." }, { status: 404 });
    if (!canManage(role)) return Response.json({ error: "Only the owner can manage access." }, { status: 403 });
    return action(tx, user.id);
  });
}

export async function listShares(tx: Transaction, id: string) {
  return tx.select({ userId: users.id, email: users.email, name: users.name, role: shares.role })
    .from(shares).innerJoin(users, eq(shares.userId, users.id))
    .where(eq(shares.documentId, id)).orderBy(users.name, users.email);
}

export type SharedUser = Awaited<ReturnType<typeof listShares>>[number];
