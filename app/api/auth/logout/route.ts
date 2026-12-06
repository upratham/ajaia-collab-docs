import { currentUser, endSession } from "../../../../lib/session";

export async function POST() {
  const user = await currentUser();
  await endSession();
  if (!user) return Response.json({ error: "Please sign in." }, { status: 401 });
  return Response.json({ ok: true });
}
