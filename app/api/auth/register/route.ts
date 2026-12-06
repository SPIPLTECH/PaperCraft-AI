import { z } from "zod"; import bcrypt from "bcryptjs";
import { route, ApiError } from "@/lib/api"; import { isAdminEmail } from "@/lib/roles"; import { createSession } from "@/lib/auth"; import { User, School } from "@/models"; import { Phone } from "@/lib/validations";
const S = z.object({
  name: z.string().trim().min(2).max(80), email: z.string().trim().email().toLowerCase(), password: z.string().min(8).max(100),
  school: z.object({
    name: z.string().trim().min(2, "School name is required").max(120), address: z.string().trim().min(5, "School address is required").max(300),
    principalName: z.string().trim().min(2, "Principal / authorised person name is required").max(100), principalDesignation: z.string().trim().min(2, "Designation is required").max(80),
    contactNo: Phone, email: z.string().trim().toLowerCase().email("Enter a valid school email ID"),
  }),
});
const academicYear = () => { const d = new Date(), y = d.getMonth() >= 5 ? d.getFullYear() : d.getFullYear() - 1; return `${y}–${String(y + 1).slice(2)}`; };
export const POST = route(async req => {
  const b = S.parse(await req.json());
  if (isAdminEmail(b.email)) throw new ApiError(409, "This email is reserved");
  if (await User.exists({ email: b.email })) throw new ApiError(409, "An account with this email already exists");
  const u = await User.create({ name: b.name, email: b.email, passwordHash: await bcrypt.hash(b.password, 12) });
  try { await School.create({ ...b.school, owner: u._id, teacherName: b.name, academicYear: academicYear() }); }
  catch (e) { await u.deleteOne(); throw e; }
  await createSession(String(u._id));
  return { user: { _id: String(u._id), name: u.name, email: u.email, role: u.role } };
}, { auth: false, rate: { name: "register", max: 10, windowMs: 3600_000 } });
