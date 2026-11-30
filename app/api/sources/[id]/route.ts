import { z } from "zod"; import { route, owned } from "@/lib/api"; import { AcademicSource, SourceChunk } from "@/models";
const P = z.object({ title: z.string().trim().min(2).max(150), board: z.string().max(60), standard: z.string().max(10), subject: z.string().max(80), approved: z.boolean(),
  chapters: z.array(z.object({ name: z.string().trim().min(1).max(200), topics: z.array(z.object({ name: z.string().trim().min(1).max(200), subtopics: z.array(z.string().max(200)).max(30) })).max(60), learningOutcomes: z.array(z.string().max(300)).max(30) })).max(80) }).partial();
export const GET = route(async (_r, { params, userId }) => ({ source: await owned(AcademicSource, params.id, userId) }));
export const PATCH = route(async (req, { params, userId }) => { const s: any = await owned(AcademicSource, params.id, userId); s.set(P.parse(await req.json())); await s.save(); return { source: s }; });
export const DELETE = route(async (_r, { params, userId }) => { const s: any = await owned(AcademicSource, params.id, userId); await SourceChunk.deleteMany({ source: s._id }); await s.deleteOne(); return { ok: true }; });
