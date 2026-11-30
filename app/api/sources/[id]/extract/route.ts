import { route, owned, ApiError } from "@/lib/api"; import { AcademicSource, SourceChunk } from "@/models"; import { notify } from "@/services/notify"; import { extractChapters } from "@/services/ai/syllabusService";
export const maxDuration = 180;
export const POST = route(async (_r, { params, userId }) => {
  const s: any = await owned(AcademicSource, params.id, userId);
  if (s.status !== "extracted") throw new ApiError(400, "This source has no extracted text");
  const chunks = await SourceChunk.find({ source: s._id }).sort({ i: 1 }).select("text").lean();
  if (!chunks.length) throw new ApiError(400, "This source has no text. Add chapters manually.");
  s.chapters = await extractChapters(userId, chunks.map((c: any) => c.text).join("\n"), s.board ?? "school", s.kind); s.approved = false; await s.save();
  await notify(userId, "Chapters identified", `${s.title}: ${s.chapters.length} chapters ready for review`, `/sources/${s._id}`);
  return { source: s };
}, { rate: { name: "extract", max: 30, windowMs: 3600_000 } });
