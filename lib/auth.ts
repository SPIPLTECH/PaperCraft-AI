import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
export const COOKIE = "pc_session";
const key = () => { const s = process.env.AUTH_SECRET; if (!s || s.length < 16) throw new Error("AUTH_SECRET must be set (16+ chars)"); return new TextEncoder().encode(s); };
export async function createSession(userId: string) {
  const token = await new SignJWT({ uid: userId }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("7d").sign(key());
  cookies().set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 7 });
}
export function destroySession() { cookies().set(COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 }); }
export async function getSessionUserId(): Promise<string | null> {
  const t = cookies().get(COOKIE)?.value; if (!t) return null;
  try { const { payload } = await jwtVerify(t, key()); return (payload.uid as string) ?? null; } catch { return null; }
}
