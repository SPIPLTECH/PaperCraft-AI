import { route } from "@/lib/api"; import { Notification } from "@/models";
export const GET = route(async (_r, { userId }) => ({ items: await Notification.find({ owner: userId }).sort({ createdAt: -1 }).limit(20).lean(), unread: await Notification.countDocuments({ owner: userId, read: false }) }));
export const POST = route(async (_r, { userId }) => { await Notification.updateMany({ owner: userId, read: false }, { read: true }); return { ok: true }; });
export const DELETE = route(async (_r, { userId }) => { await Notification.deleteMany({ owner: userId }); return { ok: true }; });
