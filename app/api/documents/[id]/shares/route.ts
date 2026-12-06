import { eq } from "drizzle-orm";
import { z } from "zod";
import { shares, users } from "../../../../../db/schema";
import { listShares, manageShares } from "../../../../../lib/sharing";

const shareInput = z.strictObject({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  role: z.enum(["editor", "viewer"]),
});
type Context = RouteContext<"/api/documents/[id]/shares">;

export async function GET(_request: Request, context: Context) {
  const { id } = await context.params;
  return manageShares(id, async tx => Response.json({ shares: await listShares(tx, id) }));
}

export async function POST(request: Request, context: Context) {
  const { id } = await context.params;
  return manageShares(id, async (tx, ownerId) => {
    const input = shareInput.safeParse(await request.json().catch(() => null));
    if (!input.success) return Response.json({ error: "Enter a valid email and choose an editor or viewer role." }, { status: 400 });
    const { email, role } = input.data;
    const [recipient] = await tx.select({ id: users.id }).from(users).where(eq(users.email, email));
    if (!recipient) return Response.json({ error: "No account uses that email address." }, { status: 404 });
    if (recipient.id === ownerId) return Response.json({ error: "You already own this document." }, { status: 400 });
    await tx.insert(shares).values({ documentId: id, userId: recipient.id, role })
      .onConflictDoUpdate({ target: [shares.documentId, shares.userId], set: { role } });
    return Response.json({ shares: await listShares(tx, id) });
  });
}
