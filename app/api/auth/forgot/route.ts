import crypto from "crypto"; import { z } from "zod"; import { route, ApiError } from "@/lib/api"; import { isAdminEmail } from "@/lib/roles"; import { PasswordReset, User } from "@/models"; import { sendMail, mailConfigured } from "@/services/mail"; import { OTP_MINUTES, otpHash } from "@/lib/otp";

const html = (otp: string) => `<div style="font-family:Segoe UI,Arial,sans-serif;max-width:440px;margin:auto;padding:28px;border:1px solid #e0e0e0;border-radius:10px">
  <div style="font-size:16px;font-weight:600;color:#0F6CBD">PaperCraft AI</div>
  <h2 style="font-size:20px;color:#242424;margin:18px 0 8px">Your password reset code</h2>
  <p style="color:#424242;font-size:14px;margin:0 0 18px">Enter this code on the reset page. It works for ${OTP_MINUTES} minutes.</p>
  <div style="font-size:32px;font-weight:700;letter-spacing:10px;color:#0B2E4F;background:#EBF3FC;border-radius:8px;padding:14px;text-align:center">${otp}</div>
  <p style="color:#616161;font-size:12px;margin:18px 0 0">If you did not ask to reset your password, ignore this email. Your password stays the same.</p></div>`;

export const POST = route(async req => {
  const { email } = z.object({ email: z.string().trim().email().toLowerCase() }).parse(await req.json());
  const u: any = isAdminEmail(email) ? null : await User.findOne({ email }); let devOtp: string | undefined;
  if (u) {
    const otp = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
    await PasswordReset.updateMany({ user: u._id, used: false }, { used: true }); // only the newest code works
    await PasswordReset.create({ user: u._id, tokenHash: otpHash(String(u._id), otp), expiresAt: new Date(Date.now() + OTP_MINUTES * 60_000) });
    if (mailConfigured()) {
      try { await sendMail(email, `${otp} is your PaperCraft AI reset code`, `Your PaperCraft AI password reset code is ${otp}. It works for ${OTP_MINUTES} minutes.\n\nIf you did not ask for this, ignore this email.`, html(otp)); }
      catch (e) { console.error("[forgot] email failed:", (e as Error).message); throw new ApiError(503, "We could not send the email right now. Please try again in a few minutes."); }
    } else if (process.env.NODE_ENV !== "production") { console.log("[password reset OTP]", email, otp); devOtp = otp; }
    else { console.error("Password reset requested but email is not configured"); throw new ApiError(503, "Password reset by email is not available right now. Contact your administrator."); }
  }
  return { ok: true, message: `If an account exists for ${email}, a 6-digit code has been sent to it. Check your inbox and spam folder.`, ...(devOtp ? { devOtp } : {}) };
}, { auth: false, rate: { name: "forgot", max: 8, windowMs: 3600_000 } });
