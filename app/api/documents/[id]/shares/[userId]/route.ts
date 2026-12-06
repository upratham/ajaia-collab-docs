import { and, eq } from "drizzle-orm";
import { shares } from "../../../../../../db/schema";
import { listShares, manageShares } from "../../../../../../lib/sharing";

export async function DELETE(_request: Request, context: RouteContext<"/api/documents/[id]/shares/[userId]">) {
  const { id, userId } = await context.params;
  return manageShares(id, async tx => {
    await tx.delete(shares).where(and(eq(shares.documentId, id), eq(shares.userId, userId)));
    return Response.json({ shares: await listShares(tx, id) });
  });
}
