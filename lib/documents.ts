import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/client";
import { documents, shares, users } from "../db/schema";

export const titleSchema = z.string().trim().min(1).max(200).refine(title => !title.includes("\0"));

export const documentFields = {
  id: documents.id, owner_id: documents.ownerId, title: documents.title,
  content_html: documents.contentHtml, created_at: documents.createdAt, updated_at: documents.updatedAt,
};

export async function listDocuments(userId: string) {
  const summary = { id: documents.id, title: documents.title, updated_at: documents.updatedAt };
  const [owned, shared] = await Promise.all([
    db.select(summary).from(documents).where(eq(documents.ownerId, userId))
      .orderBy(desc(documents.updatedAt), documents.id),
    db.select({ ...summary, owner_name: users.name, role: shares.role }).from(shares)
      .innerJoin(documents, eq(documents.id, shares.documentId))
      .innerJoin(users, eq(users.id, documents.ownerId)).where(eq(shares.userId, userId))
      .orderBy(desc(documents.updatedAt), documents.id),
  ]);
  return { owned, shared };
}
