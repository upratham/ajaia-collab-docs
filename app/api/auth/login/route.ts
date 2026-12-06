import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../../../db/client";
import { users } from "../../../../db/schema";
import { startSession } from "../../../../lib/session";

const credentials = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(1),
});

export async function POST(request: Request) {
  const input = credentials.safeParse(await request.json().catch(() => null));
  if (!input.success) {
    return Response.json({ error: "Enter a valid email address and password." }, { status: 400 });
  }
  const [user] = await db.select().from(users).where(eq(users.email, input.data.email));
  if (!user || !(await bcrypt.compare(input.data.password, user.passwordHash))) {
    return Response.json({ error: "Incorrect email or password." }, { status: 401 });
  }
  await startSession(user.id);
  return Response.json({ user: { id: user.id, name: user.name, email: user.email } });
}
