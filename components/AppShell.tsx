"use client";
import Link from "next/link"; import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Bell, BookOpen, ChevronRight, FilePlus2, FolderOpen, GraduationCap, LayoutDashboard, LayoutTemplate, Library, LogOut, Menu, School as SchoolIcon, Search, Settings as SettingsIcon, X } from "lucide-react";
import { api, cx } from "@/lib/client"; import type { SchoolT } from "@/types";

const Ctx = createContext<{ schools: SchoolT[]; current: string; setCurrent: (id: string) => void; reload: () => void; user: { name: string; email: string; role?: string } | null }>({ schools: [], current: "", setCurrent: () => {}, reload: () => {}, user: null });
export const useShell = () => useContext(Ctx);
const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard }, { href: "/exams/new", label: "Create Question Paper", icon: FilePlus2 },
  { href: "/exams", label: "My Examinations", icon: FolderOpen }, { href: "/question-bank", label: "Question Bank", icon: Library },
  { href: "/sources", label: "Academic Sources", icon: BookOpen }, { href: "/schools", label: "School Profiles", icon: SchoolIcon },
  { href: "/templates", label: "Templates & Rules", icon: LayoutTemplate }, { href: "/settings", label: "Settings", icon: SettingsIcon },
];
const LABELS: Record<string, string> = { dashboard: "Dashboard", exams: "My Examinations", new: "Create Question Paper", "question-bank": "Question Bank", sources: "Academic Sources", schools: "School Profiles", templates: "Templates & Rules", settings: "Settings" };

export default function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname(); const router = useRouter();
  const [schools, setSchools] = useState<SchoolT[]>([]); const [current, setCur] = useState(""); const [user, setUser] = useState<{ name: string; email: string; role?: string } | null>(null);
  const [notes, setNotes] = useState<{ items: any[]; unread: number }>({ items: [], unread: 0 });
  const loadNotes = () => api("/api/notifications").then(setNotes).catch(() => {});
  useEffect(() => { loadNotes(); const t = setInterval(loadNotes, 60000); return () => clearInterval(t); }, []);
  const [open, setOpen] = useState(false); const [q, setQ] = useState("");
  const reload = () => api<{ schools: SchoolT[] }>("/api/schools").then(d => setSchools(d.schools)).catch(() => {});
  useEffect(() => { reload(); api("/api/auth/me").then(d => setUser(d.user)).catch(() => {}); setCur(localStorage.getItem("pc_school") ?? ""); }, []);
  useEffect(() => setOpen(false), [path]);
  const setCurrent = (id: string) => { setCur(id); localStorage.setItem("pc_school", id); };
  const crumbs = path.split("/").filter(Boolean).map((s, i, a) => ({ label: LABELS[s] ?? (a[i - 1] === "exams" ? "Examination" : a[i - 1] === "sources" ? "Source" : s), href: "/" + a.slice(0, i + 1).join("/") }));
  const logout = async () => { await api("/api/auth/logout", { method: "POST", body: {} }); router.push("/login"); };
  const side = (
    <nav className="flex h-full flex-col">
      <div className="flex h-14 items-center gap-2 border-b border-white/10 px-4"><GraduationCap className="h-5 w-5 text-white" /><div><div className="text-sm font-semibold leading-none text-white">PaperCraft AI</div><div className="mt-1 text-[10px] leading-none text-white/60">Teacher&apos;s Assessment Studio</div></div></div>
      <div className="flex-1 space-y-0.5 p-2">{NAV.map(n => { const on = n.href === "/exams" ? path === "/exams" : path === n.href || (n.href !== "/exams/new" && path.startsWith(n.href + "/")) || (n.href === "/exams" && false);
        return <Link key={n.href} href={n.href} className={cx("flex items-center gap-2.5 rounded-md px-3 py-2 text-sm", on ? "bg-white/10 font-medium text-white" : "text-white/70 hover:bg-white/5 hover:text-white")}><n.icon className="h-4 w-4" />{n.label}</Link>; })}</div>
      <div className="border-t border-white/10 p-3 text-[10px] text-white/50">SPIPL SI Tech</div>
    </nav>);
  return (
    <Ctx.Provider value={{ schools, current, setCurrent, reload, user }}>
      <div className="min-h-screen">
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 bg-navy lg:block">{side}</aside>
        {open && <div className="fixed inset-0 z-40 lg:hidden"><div className="absolute inset-0 bg-navy/40" onClick={() => setOpen(false)} /><aside className="absolute inset-y-0 left-0 w-60 bg-navy">{side}</aside></div>}
        <div className="lg:pl-60">
          <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-line bg-white px-4">
            <button className="rounded p-1.5 text-slate2 hover:bg-canvas lg:hidden" onClick={() => setOpen(o => !o)} aria-label="Menu">{open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
            <ol className="hidden min-w-0 items-center gap-1 text-sm text-muted sm:flex">{crumbs.map((c, i) => <li key={c.href} className="flex items-center gap-1 truncate">{i > 0 && <ChevronRight className="h-3.5 w-3.5" />}{i === crumbs.length - 1 ? <span className="font-medium text-ink">{c.label}</span> : <Link href={c.href} className="hover:text-ink">{c.label}</Link>}</li>)}</ol>
            <div className="ml-auto flex items-center gap-2">
              <form onSubmit={e => { e.preventDefault(); router.push(`/exams?q=${encodeURIComponent(q)}`); }} className="relative hidden md:block"><Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted" /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search examinations" aria-label="Search examinations" className="h-9 w-56 rounded-md border border-line bg-canvas pl-8 pr-2 text-sm focus:border-accent focus:outline-none" /></form>
              <details className="relative"><summary onClick={() => { if (notes.unread) api("/api/notifications", { method: "POST", body: {} }).then(() => setTimeout(loadNotes, 1500)); }} className="relative flex h-9 w-9 cursor-pointer list-none items-center justify-center rounded-md hover:bg-canvas" aria-label="Notifications"><Bell className="h-4 w-4 text-slate2" />{notes.unread > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[9px] font-semibold text-white">{notes.unread}</span>}</summary>
                <div className="absolute right-0 z-30 mt-1 w-80 max-w-[90vw] rounded-md border border-line bg-white shadow-lg"><div className="flex items-center justify-between border-b border-line px-3 py-2 text-xs font-semibold text-navy">Notifications<button className="font-normal text-muted hover:text-danger" onClick={() => api("/api/notifications", { method: "DELETE" }).then(loadNotes)}>Clear all</button></div>
                  <ul className="max-h-80 divide-y divide-line overflow-y-auto">{notes.items.length === 0 ? <li className="px-3 py-6 text-center text-xs text-muted">No notifications</li> : notes.items.map((n: any) => <li key={n._id}><Link href={n.href || "#"} className={cx("block px-3 py-2 hover:bg-canvas", !n.read && "bg-blue-50/50")}><div className="text-sm font-medium text-ink">{n.title}</div><div className="text-xs text-muted">{n.body}</div></Link></li>)}</ul></div></details>
              
<select aria-label="Current school" value={current} onChange={e => setCurrent(e.target.value)} className="h-9 max-w-[11rem] rounded-md border border-line bg-white px-2 text-sm"><option value="">All schools</option>{schools.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}</select>
              <div className="flex items-center gap-2 border-l border-line pl-3"><div className="hidden text-right sm:block"><div className="text-xs font-medium text-ink">{user?.name ?? "…"}</div><div className="text-[10px] text-muted">{user?.role === "admin" ? "Admin" : "Teacher"}</div></div><button onClick={logout} aria-label="Log out" title="Log out" className="rounded p-1.5 text-slate2 hover:bg-canvas"><LogOut className="h-4 w-4" /></button></div>
            </div>
          </header>
          <main className="mx-auto max-w-[1600px] p-4 sm:p-6">{children}</main>
        </div>
      </div>
    </Ctx.Provider>
  );
}
