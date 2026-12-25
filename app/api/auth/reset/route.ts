import crypto from "crypto"; import bcrypt from "bcryptjs"; import { z } from "zod"; import { route, ApiError } from "@/lib/api"; import { PasswordReset, User } from "@/models"; import { otpHash } from "@/lib/otp";
const MAX_ATTEMPTS = 5;
export const POST = route(async req => {
  const b = z.object({ email: z.string().trim().email().toLowerCase(), otp: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code from the email"), password: z.string().min(8, "Password must be at least 8 characters").max(100) }).parse(await req.json());
  const bad = "This code is incorrect or has expired. Request a new code.";
  const u: any = await User.findOne({ email: b.email }).select("_id"); if (!u) throw new ApiError(400, bad);
  const r: any = await PasswordReset.findOne({ user: u._id, used: false, expiresAt: { $gt: new Date() } }).sort({ createdAt: -1 });
  if (!r || r.attempts >= MAX_ATTEMPTS) throw new ApiError(400, bad);
  const ok = crypto.timingSafeEqual(Buffer.from(r.tokenHash, "hex"), Buffer.from(otpHash(String(u._id), b.otp), "hex"));
  if (!ok) {
    r.attempts += 1; if (r.attempts >= MAX_ATTEMPTS) r.used = true; await r.save();
    const left = MAX_ATTEMPTS - r.attempts;
    throw new ApiError(400, left > 0 ? `Incorrect code. ${left} ${left === 1 ? "try" : "tries"} left.` : "Too many wrong tries. Request a new code.");
  }
  await User.updateOne({ _id: u._id }, { passwordHash: await bcrypt.hash(b.password, 12) });
  await PasswordReset.updateMany({ user: u._id, used: false }, { used: true });
  return { ok: true };
}, { auth: false, rate: { name: "reset", max: 20, windowMs: 3600_000 } });
