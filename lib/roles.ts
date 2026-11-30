import crypto from "crypto";
/** Admin credentials come only from the server environment (.env): ADMIN_EMAIL and ADMIN_PASSWORD. */
export function adminCreds(): { email: string; password: string } | null {
  const email = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase(), password = process.env.ADMIN_PASSWORD ?? "";
  return email && password ? { email, password } : null;
}
export const isAdminEmail = (email: string) => { const a = adminCreds(); return !!a && a.email === email.trim().toLowerCase(); };
export function safeEqual(a: string, b: string) { const h = (s: string) => crypto.createHash("sha256").update(s).digest(); return crypto.timingSafeEqual(h(a), h(b)); }
