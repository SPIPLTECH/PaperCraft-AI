import { route, owned, ApiError } from "@/lib/api"; import { Question } from "@/models"; import { QPatch } from "@/lib/validations";
export const PATCH = route(async (req, { params, userId }) => {
  const q: any = await owned(Question, params.id, userId); const b = QPatch.parse(await req.json());
  const content = Object.keys(b).filter(k => k !== "locked");
  if (q.locked && content.length && b.locked !== false) throw new ApiError(409, "This question is locked. Unlock it to edit.", { locked: true });
  q.set(b); if (content.length) q.edited = true; await q.save(); return { question: q };
});
export const DELETE = route(async (req, { params, userId }) => {
  const q: any = await owned(Question, params.id, userId);
  if (q.locked && req.nextUrl.searchParams.get("confirm") !== "1") throw new ApiError(409, "This question is locked. Confirm to remove it.", { locked: true });
  await q.deleteOne(); return { ok: true };
});
