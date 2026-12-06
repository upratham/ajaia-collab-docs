import { z } from "zod";
import { currentUser } from "../../../lib/session";
import { documentFields, listDocuments, titleSchema } from "../../../lib/documents";
import { db } from "../../../db/client";
import { documents } from "../../../db/schema";

export async function GET() {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Please sign in." }, { status: 401 });
  return Response.json(await listDocuments(user.id));
}

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Please sign in." }, { status: 401 });
  const raw = await request.text();
  let body: unknown = {};
  if (raw.length) {
    try { body = JSON.parse(raw); }
    catch { return Response.json({ error: "Enter a valid JSON object." }, { status: 400 }); }
  }
  const parsed = z.strictObject({ title: titleSchema.optional() }).safeParse(body);
  if (!parsed.success) return Response.json({ error: "Supply an optional title of 1 to 200 characters." }, { status: 400 });
  const [doc] = await db.insert(documents).values({
    id: crypto.randomUUID(), ownerId: user.id, title: parsed.data.title,
  }).returning(documentFields);
  return Response.json({ ...doc, role: "owner" }, { status: 201 });
}
