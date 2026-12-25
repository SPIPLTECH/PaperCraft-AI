import { z } from "zod"; import { route, owned, ApiError } from "@/lib/api"; import { AcademicSource, SourceChunk } from "@/models"; import { chunkPages } from "@/lib/text";
export const maxDuration = 60;
/** Receives one batch of page text for a source being read in the browser; `done` marks it ready. Batches arrive in order. */
const B = z.object({
  pages: z.array(z.object({ page: z.number().int().min(1).optional(), text: z.string().max(400_000) })).max(2000).default([]),
  done: z.boolean().default(false), pageCount: z.number().int().min(0).max(100_000).optional(),
  file: z.object({ url: z.string().url(), key: z.string().max(300) }).optional(),
});
export const POST = route(async (req, { params, userId }) => {
  const s: any = await owned(AcademicSource, params.id, userId); const b = B.parse(await req.json());
  if (s.status === "extracted" && b.pages.length) throw new ApiError(400, "This source is already complete");
  const chunks = chunkPages(b.pages);
  if (chunks.length) {
    const offset = await SourceChunk.countDocuments({ source: s._id });
    await SourceChunk.insertMany(chunks.map(c => ({ ...c, i: c.i + offset, source: s._id, owner: userId })), { ordered: false });
    s.charCount = (s.charCount ?? 0) + b.pages.reduce((n, p) => n + p.text.length, 0);
  }
  // Only a file this server's Cloudinary account stored can be attached.
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  if (b.file && cloud && b.file.url.startsWith(`https://res.cloudinary.com/${cloud}/`)) { s.fileUrl = b.file.url; s.fileKey = `cld:${b.file.key}`; }
  if (b.pageCount) s.pageCount = b.pageCount;
  if (b.done) {
    const total = await SourceChunk.countDocuments({ source: s._id });
    if (!total) { s.status = "failed"; s.error = "No readable text was found in this file. Try a clearer scan, or add chapters manually."; }
    else { s.status = "extracted"; s.error = undefined; }
  }
  await s.save();
  return { source: s };
}, { rate: { name: "upload-text", max: 3000, windowMs: 3600_000 } });
