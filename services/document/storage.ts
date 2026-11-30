import crypto from "crypto"; import fs from "fs/promises"; import path from "path";
export interface Stored { key: string; url: string }
const dir = () => path.join(process.cwd(), "uploads");
const cloud = () => process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET;
export async function saveFile(buf: Buffer, originalName: string, mime: string): Promise<Stored> {
  const id = crypto.randomUUID(); const ext = path.extname(originalName).toLowerCase().replace(/[^.a-z0-9]/g, "");
  if (cloud()) {
    const ts = Math.floor(Date.now() / 1000).toString(); const publicId = `papercraft/${id}`;
    const sig = crypto.createHash("sha1").update(`public_id=${publicId}&timestamp=${ts}${process.env.CLOUDINARY_API_SECRET}`).digest("hex");
    const fd = new FormData(); fd.append("file", new Blob([new Uint8Array(buf)], { type: mime }), originalName); fd.append("api_key", process.env.CLOUDINARY_API_KEY!); fd.append("timestamp", ts); fd.append("public_id", publicId); fd.append("signature", sig);
    const res = await fetch(`https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/auto/upload`, { method: "POST", body: fd });
    if (!res.ok) throw new Error(`Cloudinary upload failed (${res.status})`);
    const j: any = await res.json(); return { key: `cld:${j.public_id}`, url: j.secure_url };
  }
  await fs.mkdir(dir(), { recursive: true }); const key = id + ext; await fs.writeFile(path.join(dir(), key), buf);
  return { key, url: `/api/files/${key}` };
}
export async function readLocal(key: string): Promise<Buffer> { if (!/^[a-f0-9-]{36}\.?[a-z0-9]*$/.test(key)) throw new Error("bad key"); return fs.readFile(path.join(dir(), key)); }
export async function fetchBytes(url: string): Promise<Buffer | null> {
  try {
    if (url.startsWith("/api/files/")) return await readLocal(url.slice("/api/files/".length));
    if (!/^https:\/\/res\.cloudinary\.com\//.test(url)) return null;
    const r = await fetch(url); return r.ok ? Buffer.from(await r.arrayBuffer()) : null;
  } catch { return null; }
}
