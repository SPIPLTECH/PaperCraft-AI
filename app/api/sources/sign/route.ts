import crypto from "crypto"; import { route } from "@/lib/api";
/** Signature for uploading the original file straight from the browser to Cloudinary (no server size limit). */
export const POST = route(async () => {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME, key = process.env.CLOUDINARY_API_KEY, secret = process.env.CLOUDINARY_API_SECRET;
  if (!cloud || !key || !secret) return { enabled: false };
  const timestamp = Math.floor(Date.now() / 1000).toString(); const publicId = `papercraft/${crypto.randomUUID()}`;
  const signature = crypto.createHash("sha1").update(`public_id=${publicId}&timestamp=${timestamp}${secret}`).digest("hex");
  return { enabled: true, maxBytes: Number(process.env.CLOUDINARY_MAX_MB ?? 10) * 1024 * 1024, url: `https://api.cloudinary.com/v1_1/${cloud}/auto/upload`, apiKey: key, timestamp, publicId, signature };
}, { rate: { name: "upload-sign", max: 60, windowMs: 3600_000 } });
