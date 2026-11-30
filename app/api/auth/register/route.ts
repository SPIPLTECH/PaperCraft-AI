import { z } from "zod"; import bcrypt from "bcryptjs";
import { route, ApiError } from "@/lib/api"; import { isAdminEmail } from "@/lib/roles"; import { createSession } from "@/lib/auth"; import { User } from "@/models";
const S = z.object({ name: z.string().trim().min(2).max(80), email: z.string().trim().email().toLowerCase(), password: z.string().min(8).max(100) });
export const POST = route(async req => {
  const b = S.parse(await req.json());
  if (isAdminEmail(b.email)) throw new ApiError(409, "This email is reserved");
  if (await User.exists({ email: b.email })) throw new ApiError(409, "An account with this email already exists");
  const u = await User.create({ name: b.name, email: b.email, passwordHash: await bcrypt.hash(b.password, 12) });
  await createSession(String(u._id));
  return { user: { _id: String(u._id), name: u.name, email: u.email, role: u.role } };
}, { auth: false, rate: { name: "register", max: 10, windowMs: 3600_000 } });
