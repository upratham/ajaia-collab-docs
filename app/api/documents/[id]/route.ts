import { eq, sql } from "drizzle-orm";
import sanitizeHtml from "sanitize-html";
import { z } from "zod";
import { currentUser } from "../../../../lib/session";
import { canEdit, canManage, getAccess } from "../../../../lib/access";
import { documentFields, titleSchema } from "../../../../lib/documents";
import { db } from "../../../../db/client";
import { documents } from "../../../../db/schema";

const patch = z.strictObject({ title: titleSchema.optional(), content_html: z.string().optional() })
  .refine((value) => Object.keys(value).length > 0);
type Context = RouteContext<"/api/documents/[id]">;

async function documentRequest(request: Request, context: Context) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Please sign in." }, { status: 401 });
  const { id } = await context.params;
  const method = request.method;
  const body = method === "PATCH" ? await request.json().catch(() => null) : null;
  return db.transaction(async (tx) => {
    const role = await getAccess(user.id, id, tx);
    if (!role) return Response.json({ error: "Document not found." }, { status: 404 });
    const target = eq(documents.id, id);
    if (method === "GET") {
      const [doc] = await tx.select(documentFields).from(documents).where(target);
      return Response.json({ ...doc, role });
    }
    if (method === "DELETE") {
      if (!canManage(role)) return Response.json({ error: "Only the owner can delete this document." }, { status: 403 });
      await tx.delete(documents).where(target);
      return Response.json({ ok: true });
    }
    if (!canEdit(role)) return Response.json({ error: "This document is read-only." }, { status: 403 });
    const parsed = patch.safeParse(body);
    if (!parsed.success) return Response.json({ error: "Send a title of 1 to 200 characters or HTML content." }, { status: 400 });
    const { title, content_html } = parsed.data;
    const [doc] = await tx.update(documents).set({
      title, contentHtml: content_html === undefined ? undefined : sanitizeHtml(content_html),
      updatedAt: sql`CURRENT_TIMESTAMP`,
    }).where(target).returning(documentFields);
    return Response.json({ ...doc, role });
  }, { behavior: method === "GET" ? "deferred" : "immediate" });
}

export { documentRequest as GET, documentRequest as PATCH, documentRequest as DELETE };
