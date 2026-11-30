import { z } from "zod"; import bcrypt from "bcryptjs";
import { route, ApiError } from "@/lib/api"; import { createSession } from "@/lib/auth"; import { User } from "@/models"; import { adminCreds, safeEqual } from "@/lib/roles";
const S = z.object({ email: z.string().trim().email().toLowerCase(), password: z.string().min(1) });
export const POST = route(async req => {
  const b = S.parse(await req.json()); const admin = adminCreds();
  // Admin: credentials are defined in .env (ADMIN_EMAIL / ADMIN_PASSWORD). The account is created/synced on login.
  if (admin && b.email === admin.email) {
    if (!safeEqual(b.password, admin.password)) throw new ApiError(401, "Incorrect email or password");
    let u: any = await User.findOne({ email: admin.email });
    if (!u) u = await User.create({ name: "Administrator", email: admin.email, passwordHash: await bcrypt.hash(admin.password, 12), role: "admin" });
    else if (u.role !== "admin" || !(await bcrypt.compare(admin.password, u.passwordHash))) { u.role = "admin"; u.passwordHash = await bcrypt.hash(admin.password, 12); await u.save(); }
    await createSession(String(u._id));
    return { user: { _id: String(u._id), name: u.name, email: u.email, role: "admin" } };
  }
  const u = await User.findOne({ email: b.email });
  if (!u || u.role === "admin" || !(await bcrypt.compare(b.password, u.passwordHash))) throw new ApiError(401, "Incorrect email or password");
  await createSession(String(u._id));
  return { user: { _id: String(u._id), name: u.name, email: u.email, role: u.role } };
}, { auth: false, rate: { name: "login", max: 15, windowMs: 600_000 } });
