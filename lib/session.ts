import { cookies } from "next/headers";
import { errors, jwtVerify, SignJWT } from "jose";
import { eq } from "drizzle-orm";
import { db } from "../db/client";
import { users } from "../db/schema";

const lifetime = 7 * 24 * 60 * 60;
const cookieName = "ajaia_session";

function signingKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new Error("Set SESSION_SECRET to at least 32 random bytes.");
  }
  return new TextEncoder().encode(secret);
}

export async function startSession(userId: string) {
  const token = await new SignJWT({}).setProtectedHeader({ alg: "HS256" })
    .setSubject(userId).setIssuedAt().setExpirationTime(Math.floor(Date.now() / 1000) + lifetime)
    .sign(signingKey());
  (await cookies()).set(cookieName, token, {
    httpOnly: true, secure: process.env.NODE_ENV === "production",
    sameSite: "lax", path: "/", maxAge: lifetime,
  });
}

export async function currentUser() {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token) return null;

  let id: string | undefined;
  try {
    const { payload } = await jwtVerify(token, signingKey(), {
      algorithms: ["HS256"], requiredClaims: ["sub", "exp"],
    });
    id = payload.sub;
  } catch (error) {
    if (error instanceof errors.JOSEError) return null;
    throw error;
  }
  if (!id) return null;
  const [user] = await db.select({ id: users.id, email: users.email, name: users.name })
    .from(users).where(eq(users.id, id));
  return user ?? null;
}

export async function endSession() {
  (await cookies()).delete(cookieName);
}
