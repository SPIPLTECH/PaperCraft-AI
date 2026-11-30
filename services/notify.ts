import { Notification } from "@/models";
export async function notify(owner: string, title: string, body?: string, href?: string) { try { await Notification.create({ owner, title, body, href }); } catch { /* notifications must never break the main action */ } }
