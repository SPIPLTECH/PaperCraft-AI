export class ApiErr extends Error { constructor(m: string, public status: number, public data: any) { super(m); } }
export async function api<T = any>(url: string, o: { method?: string; body?: unknown } = {}): Promise<T> {
  const isForm = typeof FormData !== "undefined" && o.body instanceof FormData;
  const res = await fetch(url, { method: o.method ?? (o.body ? "POST" : "GET"), headers: isForm || !o.body ? undefined : { "Content-Type": "application/json" }, body: o.body ? (isForm ? (o.body as FormData) : JSON.stringify(o.body)) : undefined });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && typeof window !== "undefined" && !location.pathname.startsWith("/login")) location.href = "/login";
  if (!res.ok) throw new ApiErr(data.error || "Request failed", res.status, data);
  return data as T;
}
export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(" ");
