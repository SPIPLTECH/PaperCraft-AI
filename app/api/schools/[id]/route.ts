import { route, owned, ApiError } from "@/lib/api"; import { School as SchoolM, Examination } from "@/models"; import { School } from "@/lib/validations";
export const GET = route(async (_r, { params, userId }) => ({ school: await owned(SchoolM, params.id, userId) }));
export const PATCH = route(async (req, { params, userId }) => { const s: any = await owned(SchoolM, params.id, userId); s.set(School.parse(await req.json())); await s.save(); return { school: s }; });
export const DELETE = route(async (_r, { params, userId }) => {
  const s: any = await owned(SchoolM, params.id, userId);
  if (await Examination.exists({ owner: userId, school: s._id })) throw new ApiError(409, "This school has examinations. Delete or move them first.");
  await s.deleteOne(); return { ok: true };
});
