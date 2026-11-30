import bcrypt from "bcryptjs"; import { z } from "zod"; import { isAdminEmail } from "@/lib/roles"; import { route, ApiError } from "@/lib/api"; import { User } from "@/models";
export const POST = route(async (req, { userId }) => {
  const b = z.object({ current: z.string().min(1), password: z.string().min(8).max(100) }).parse(await req.json()); const u: any = await User.findById(userId);
  if (u && (u.role === "admin" || isAdminEmail(u.email))) throw new ApiError(400, "The admin password is set in the server .env file (ADMIN_PASSWORD).");
  if (!u || !(await bcrypt.compare(b.current, u.passwordHash))) throw new ApiError(400, "Current password is incorrect");
  u.passwordHash = await bcrypt.hash(b.password, 12); await u.save(); return { ok: true };
}, { rate: { name: "pwd", max: 10, windowMs: 3600_000 } });
