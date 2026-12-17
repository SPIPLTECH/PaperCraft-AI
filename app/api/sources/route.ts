import { z } from "zod"; import { route, ApiError } from "@/lib/api"; import { AcademicSource, SourceChunk } from "@/models";
import { saveFile } from "@/services/document/storage"; import { sniff, extractText, chunkPages } from "@/services/document/extract";
export const maxDuration = 120;
const KINDS = ["syllabus", "textbook", "chapter", "notes", "previous_paper", "question_bank", "manual"] as const;
const Meta = z.object({ title: z.string().trim().min(2).max(150), kind: z.enum(KINDS), board: z.string().max(60).optional(), standard: z.string().max(10).optional(), subject: z.string().max(80).optional(), language: z.enum(["english", "marathi", "hindi"]).default("english") });
export const GET = route(async (req, { userId }) => {
  const u = req.nextUrl.searchParams; const q: any = { owner: userId };
  for (const k of ["standard", "subject", "kind"]) if (u.get(k)) q[k] = u.get(k);
  return { sources: await AcademicSource.find(q).sort({ createdAt: -1 }).limit(200).lean() };
});
export const POST = route(async (req, { userId }) => {
  const max = Number(process.env.MAX_UPLOAD_MB ?? 15) * 1024 * 1024;
  if (req.headers.get("content-type")?.includes("application/json")) {
    const b = Meta.parse(await req.json()); return { source: await AcademicSource.create({ ...b, owner: userId, kind: "manual", status: "extracted", chapters: [], approved: true }) };
  }
  const fd = await req.formData(); const f = fd.get("file"); if (!(f instanceof File)) throw new ApiError(400, "Choose a file to upload");
  if (f.size > max) throw new ApiError(400, `File is larger than ${max / 1024 / 1024} MB`);
  const meta = Meta.parse(Object.fromEntries([...fd.entries()].filter(([k]) => k !== "file")));
  const buf = Buffer.from(await f.arrayBuffer());
  let kind; try { kind = sniff(buf, f.type); } catch (e) { throw new ApiError(400, (e as Error).message); }
  const stored = await saveFile(buf, f.name, f.type);
  const doc: any = await AcademicSource.create({ ...meta, owner: userId, fileName: f.name.slice(0, 200), mime: f.type, fileKey: stored.key, fileUrl: stored.url, status: "uploaded", approved: true });
  try {
    const { pages, pageCount } = await extractText(buf, kind, meta.language);
    const chunks = chunkPages(pages); if (!chunks.length) throw new Error("No readable text was found in this file.");
    await SourceChunk.insertMany(chunks.map(c => ({ ...c, source: doc._id, owner: userId })));
    doc.pageCount = pageCount; doc.charCount = pages.reduce((s, p) => s + p.text.length, 0); doc.status = "extracted"; await doc.save();
  } catch (e) { doc.status = "failed"; doc.error = (e as Error).message; await doc.save(); }
  return { source: doc };
}, { rate: { name: "upload", max: 30, windowMs: 3600_000 } });
