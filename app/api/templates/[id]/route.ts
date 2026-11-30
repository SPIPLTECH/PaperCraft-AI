import { route, owned, ApiError } from "@/lib/api"; import { PaperTemplate, School } from "@/models"; import { Template } from "@/lib/validations";
export const PATCH = route(async (req, { params, userId }) => { const t: any = await owned(PaperTemplate, params.id, userId); const b = Template.parse(await req.json()); if (b.school) await owned(School, b.school, userId); t.set({ ...b, school: b.school || undefined }); await t.save(); return { template: t }; });
export const DELETE = route(async (_r, { params, userId }) => { const t: any = await owned(PaperTemplate, params.id, userId); await t.deleteOne(); return { ok: true }; });
void ApiError;
