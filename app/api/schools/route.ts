import { route } from "@/lib/api"; import { School as SchoolM } from "@/models"; import { School } from "@/lib/validations";
export const GET = route(async (_r, { userId }) => ({ schools: await SchoolM.find({ owner: userId }).sort({ createdAt: -1 }).lean() }));
export const POST = route(async (req, { userId }) => ({ school: await SchoolM.create({ ...School.parse(await req.json()), owner: userId }) }));
