import { z } from "zod"; import { route } from "@/lib/api"; import { AcademicSource } from "@/models";
/** Starts a source whose text is read in the browser and sent in parts to /api/sources/[id]/text, so any file size works. */
const B = z.object({
  title: z.string().trim().min(2, "Enter a title (at least 2 letters)").max(150), kind: z.enum(["syllabus", "textbook", "chapter", "notes", "previous_paper", "question_bank"]),
  board: z.string().max(60).optional(), standard: z.string().trim().max(20).optional(), subject: z.string().trim().max(80).optional(), language: z.enum(["english", "marathi", "hindi"]).default("english"),
  fileName: z.string().max(200), mime: z.string().max(120).optional(), pageCount: z.number().int().min(0).max(100_000).optional(),
});
export const POST = route(async (req, { userId }) => {
  const b = B.parse(await req.json());
  return { source: await AcademicSource.create({ ...b, owner: userId, status: "uploaded", approved: true }) };
}, { rate: { name: "upload", max: 60, windowMs: 3600_000 } });
