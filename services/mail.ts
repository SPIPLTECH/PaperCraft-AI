import nodemailer from "nodemailer";
export const mailConfigured = () => !!process.env.SMTP_HOST;
export async function sendMail(to: string, subject: string, text: string) {
  if (!mailConfigured()) return false;
  const t = nodemailer.createTransport({ host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT ?? 587), secure: process.env.SMTP_SECURE === "true", auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined });
  await t.sendMail({ from: process.env.SMTP_FROM ?? "PaperCraft AI <no-reply@localhost>", to, subject, text }); return true;
}
