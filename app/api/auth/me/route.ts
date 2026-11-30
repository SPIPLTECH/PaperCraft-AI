import { z } from "zod"; import { route, ApiError } from "@/lib/api"; import { User } from "@/models";
export const GET = route(async (_r, { userId }) => {
  const u = await User.findById(userId).select("name email role").lean();
  if (!u) throw new ApiError(401, "Unauthorized");
  return { user: { _id: String(u._id), name: u.name, email: u.email, role: u.role } };
});
export const PATCH = route(async (req, { userId }) => { const { name } = z.object({ name: z.string().trim().min(2).max(80) }).parse(await req.json()); await User.updateOne({ _id: userId }, { name }); return { ok: true, name }; });
