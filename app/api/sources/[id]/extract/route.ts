import { route, owned, ApiError } from "@/lib/api"; import { AcademicSource, SourceChunk } from "@/models"; import { notify } from "@/services/notify"; import { extractChapters } from "@/services/ai/syllabusService";
import { fetchBytes } from "@/services/document/storage"; import { chunkPages, extractText, looksGarbled, sniff } from "@/services/document/extract";
export const maxDuration = 300;

/** Sources uploaded before the PDF text fix were stored letter-spaced ("C P r o g r a m"); re-read the original file once. */
async function repairText(s: any, text: string): Promise<string> {
  if (!looksGarbled(text) || !s.fileUrl || s.mime !== "application/pdf") return text;
  const buf = await fetchBytes(s.fileUrl); if (!buf) return text;
  try {
    const { pages, pageCount } = await extractText(buf, sniff(buf, s.mime), s.language ?? "english"); const chunks = chunkPages(pages);
    if (!chunks.length) return text;
    await SourceChunk.deleteMany({ source: s._id }); await SourceChunk.insertMany(chunks.map(c => ({ ...c, source: s._id, owner: s.owner })));
    s.pageCount = pageCount ?? s.pageCount; s.charCount = pages.reduce((n, p) => n + p.text.length, 0);
    return chunks.map(c => c.text).join("\n");
  } catch (e) { console.error("[source repair]", (e as Error).message); return text; }
}

/** A failed upload is read again from its stored file, so the teacher can retry without uploading it again. */
async function rereadFailed(s: any) {
  const buf = s.fileUrl ? await fetchBytes(s.fileUrl) : null;
  if (!buf) throw new ApiError(400, "The original file is no longer available. Delete this source and upload the file again.");
  try {
    const { pages, pageCount } = await extractText(buf, sniff(buf, s.mime), s.language ?? "english"); const chunks = chunkPages(pages);
    if (!chunks.length) throw new Error("No readable text was found in this file.");
    await SourceChunk.deleteMany({ source: s._id }); await SourceChunk.insertMany(chunks.map(c => ({ ...c, source: s._id, owner: s.owner })));
    s.pageCount = pageCount; s.charCount = pages.reduce((n, p) => n + p.text.length, 0); s.status = "extracted"; s.error = undefined; await s.save();
  } catch (e) { s.error = (e as Error).message; await s.save(); throw new ApiError(422, s.error); }
}

export const POST = route(async (_r, { params, userId }) => {
  const s: any = await owned(AcademicSource, params.id, userId);
  if (s.status === "failed") await rereadFailed(s);
  if (s.status !== "extracted") throw new ApiError(400, "This source has no extracted text");
  const chunks = await SourceChunk.find({ source: s._id }).sort({ i: 1 }).select("text").lean();
  if (!chunks.length) throw new ApiError(400, "This source has no text. Add chapters manually.");
  const text = await repairText(s, chunks.map((c: any) => c.text).join("\n"));
  const chapters = await extractChapters(userId, text, s.board ?? "school", s.kind);
  if (!chapters.length) throw new ApiError(422, "No chapters could be identified in this document. Open the source and add chapters manually, or upload a clearer file.");
  s.chapters = chapters; s.approved = true; await s.save();
  await notify(userId, "Chapters identified", `${s.title}: ${s.chapters.length} chapters ready to use`, `/sources/${s._id}`);
  return { source: s };
}, { rate: { name: "extract", max: 30, windowMs: 3600_000 } });
