import crypto from "crypto"; import bcrypt from "bcryptjs"; import { z } from "zod"; import { route, ApiError } from "@/lib/api"; import { PasswordReset, User } from "@/models";
export const POST = route(async req => {
  const b = z.object({ token: z.string().min(20).max(200), password: z.string().min(8).max(100) }).parse(await req.json());
  const r: any = await PasswordReset.findOne({ tokenHash: crypto.createHash("sha256").update(b.token).digest("hex"), used: false, expiresAt: { $gt: new Date() } });
  if (!r) throw new ApiError(400, "This reset link is invalid or has expired. Request a new one.");
  await User.updateOne({ _id: r.user }, { passwordHash: await bcrypt.hash(b.password, 12) }); r.used = true; await r.save(); await PasswordReset.updateMany({ user: r.user, used: false }, { used: true });
  return { ok: true };
}, { auth: false, rate: { name: "reset", max: 10, windowMs: 3600_000 } });
