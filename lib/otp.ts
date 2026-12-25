import crypto from "crypto";
export const OTP_MINUTES = 10;
/** The OTP is stored only as a hash tied to the user, so a database leak does not reveal it. */
export const otpHash = (userId: string, otp: string) => crypto.createHash("sha256").update(`${userId}:${otp}:${process.env.AUTH_SECRET ?? ""}`).digest("hex");
