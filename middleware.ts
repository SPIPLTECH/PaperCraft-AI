import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";
const PUBLIC = ["/login", "/register", "/api/auth/login", "/api/auth/register", "/api/auth/logout", "/api/auth/forgot", "/api/auth/reset", "/forgot-password", "/reset-password"];
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (PUBLIC.some(p => pathname === p)) return NextResponse.next();
  let ok = false;
  const t = req.cookies.get("pc_session")?.value;
  if (t && process.env.AUTH_SECRET) { try { await jwtVerify(t, new TextEncoder().encode(process.env.AUTH_SECRET)); ok = true; } catch { ok = false; } }
  if (ok) return NextResponse.next();
  if (pathname.startsWith("/api/")) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const url = req.nextUrl.clone(); url.pathname = "/login"; url.searchParams.set("next", pathname);
  return NextResponse.redirect(url);
}
export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|pdfjs/).*)"] };
