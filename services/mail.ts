import nodemailer from "nodemailer";
/** Gmail sender from email_sender / email_password (or EMAIL_SENDER / EMAIL_PASSWORD); a custom SMTP_HOST still works. */
const sender = () => process.env.EMAIL_SENDER ?? process.env.email_sender;
const senderPass = () => (process.env.EMAIL_PASSWORD ?? process.env.email_password ?? "").replace(/\s+/g, "");
export const mailConfigured = () => !!process.env.SMTP_HOST || !!(sender() && senderPass());
function transport() {
  if (process.env.SMTP_HOST) return nodemailer.createTransport({ host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT ?? 587), secure: process.env.SMTP_SECURE === "true", auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined });
  return nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user: sender(), pass: senderPass() } });
}
export async function sendMail(to: string, subject: string, text: string, html?: string) {
  if (!mailConfigured()) return false;
  const from = process.env.SMTP_FROM ?? (sender() ? `PaperCraft AI <${sender()}>` : "PaperCraft AI <no-reply@localhost>");
  await transport().sendMail({ from, to, subject, text, html }); return true;
}
