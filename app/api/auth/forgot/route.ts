import crypto from "crypto"; import { z } from "zod"; import { route } from "@/lib/api"; import { isAdminEmail } from "@/lib/roles"; import { PasswordReset, User } from "@/models"; import { sendMail, mailConfigured } from "@/services/mail";
export const POST = route(async req => {
  const { email } = z.object({ email: z.string().trim().email().toLowerCase() }).parse(await req.json());
  const u: any = isAdminEmail(email) ? null : await User.findOne({ email }); let devLink: string | undefined;
  if (u) {
    const token = crypto.randomBytes(32).toString("hex");
    await PasswordReset.create({ user: u._id, tokenHash: crypto.createHash("sha256").update(token).digest("hex"), expiresAt: new Date(Date.now() + 3600_000) });
    const link = `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/reset-password?token=${token}`;
    if (mailConfigured()) await sendMail(email, "Reset your PaperCraft AI password", `Use this link within 1 hour to set a new password:\n${link}\n\nIf you did not ask for this, ignore this email.`);
    else if (process.env.NODE_ENV !== "production") { console.log("[password reset link]", link); devLink = link; }
    else console.error("Password reset requested but SMTP is not configured");
  }
  return { ok: true, message: "If an account exists for that email, a reset link has been sent.", ...(devLink ? { devLink } : {}) };
}, { auth: false, rate: { name: "forgot", max: 5, windowMs: 3600_000 } });
