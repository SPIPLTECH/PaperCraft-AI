import { route } from "@/lib/api"; import { quotaStatus } from "@/lib/quota";
export const GET = route(async (_r, { userId }) => ({ quota: await quotaStatus(userId) }));
