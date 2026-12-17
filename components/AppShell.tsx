"use client";
import Link from "next/link"; import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Bell, BookOpen, ChevronRight, FilePlus2, FolderOpen, LayoutDashboard, LayoutTemplate, Library, LogOut, PanelLeftClose, PanelLeftOpen, School as SchoolIcon, Search, Settings as SettingsIcon, X } from "lucide-react";
import { api, cx } from "@/lib/client"; import type { SchoolT } from "@/types";
import { Logo, Waffle } from "./icons";

const Ctx = createContext<{ schools: SchoolT[]; current: string; setCurrent: (id: string) => void; reload: () => void; user: { name: string; email: string; role?: string } | null }>({ schools: [], current: "", setCurrent: () => {}, reload: () => {}, user: null });
export const useShell = () => useContext(Ctx);
const NAV = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard }, { href: "/exams", label: "My Examinations", icon: FolderOpen },
  { href: "/question-bank", label: "Question Bank", icon: Library }, { href: "/sources", label: "Academic Sources", icon: BookOpen },
  { group: "Manage" },
  { href: "/schools", label: "School Profiles", icon: SchoolIcon }, { href: "/templates", label: "Templates & Rules", icon: LayoutTemplate }, { href: "/settings", label: "Settings", icon: SettingsIcon },
] as const;
const LABELS: Record<string, string> = { dashboard: "Home", exams: "My Examinations", new: "Create Question Paper", "question-bank": "Question Bank", sources: "Academic Sources", schools: "School Profiles", templates: "Templates & Rules", settings: "Settings" };
const initials = (n?: string) => (n ?? "").split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]!.toUpperCase()).join("") || "?";

/** Closes a popover when clicking outside it or pressing Escape. */
function useDismiss(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!open) return; const d = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) close(); }; const k = (e: KeyboardEvent) => e.key === "Escape" && close(); document.addEventListener("mousedown", d); window.addEventListener("keydown", k); return () => { document.removeEventListener("mousedown", d); window.removeEventListener("keydown", k); }; }, [open, close]);
  return ref;
}

export default function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname(); const router = useRouter();
  const [schools, setSchools] = useState<SchoolT[]>([]); const [current, setCur] = useState(""); const [user, setUser] = useState<{ name: string; email: string; role?: string } | null>(null);
  const [notes, setNotes] = useState<{ items: any[]; unread: number }>({ items: [], unread: 0 });
  const loadNotes = () => api("/api/notifications").then(setNotes).catch(() => {});
  useEffect(() => { loadNotes(); const t = setInterval(loadNotes, 60000); return () => clearInterval(t); }, []);
  const [open, setOpen] = useState(false); const [q, setQ] = useState(""); const [mini, setMini] = useState(false);
  const [bell, setBell] = useState(false); const [me, setMe] = useState(false);
  const bellRef = useDismiss(bell, () => setBell(false)); const meRef = useDismiss(me, () => setMe(false));
  const reload = () => api<{ schools: SchoolT[] }>("/api/schools").then(d => setSchools(d.schools)).catch(() => {});
  useEffect(() => { reload(); api("/api/auth/me").then(d => setUser(d.user)).catch(() => {}); setCur(localStorage.getItem("pc_school") ?? ""); setMini(localStorage.getItem("pc_nav_mini") === "1"); }, []);
  useEffect(() => { setOpen(false); setBell(false); setMe(false); }, [path]);
  const setCurrent = (id: string) => { setCur(id); localStorage.setItem("pc_school", id); };
  const toggleMini = () => setMini(m => { localStorage.setItem("pc_nav_mini", m ? "0" : "1"); return !m; });
  const crumbs = path.split("/").filter(Boolean).map((s, i, a) => ({ label: LABELS[s] ?? (a[i - 1] === "exams" ? "Examination" : a[i - 1] === "sources" ? "Source" : s), href: "/" + a.slice(0, i + 1).join("/") }));
  const logout = async () => { await api("/api/auth/logout", { method: "POST", body: {} }); router.push("/login"); };
  const openBell = () => { setBell(b => !b); if (!bell && notes.unread) api("/api/notifications", { method: "POST", body: {} }).then(() => setTimeout(loadNotes, 1500)); };
  const isOn = (href: string) => href === "/exams" ? path === "/exams" || (path.startsWith("/exams/") && path !== "/exams/new") : path === href || path.startsWith(href + "/");

  const side = (m: boolean) => (
    <nav className="flex h-full flex-col" aria-label="Main">
      <div className={cx("p-2 pt-3", m && "px-2")}>
        <Link href="/exams/new" title="Create question paper" className={cx("flex h-10 items-center gap-2 rounded-md bg-brand font-semibold text-white shadow-card transition-colors hover:bg-brand-hover active:bg-brand-pressed", m ? "justify-center" : "px-3 text-sm", path === "/exams/new" && "ring-2 ring-brand-tint2")}>
          <FilePlus2 className="h-[18px] w-[18px] shrink-0" />{!m && "New question paper"}
        </Link>
      </div>
      <div className="flex-1 space-y-0.5 overflow-y-auto px-2 py-1">{NAV.map((n, i) => {
        if ("group" in n) return m ? <div key={i} className="mx-2 my-2 border-t border-line" /> : <div key={i} className="px-3 pb-1 pt-4 text-xs font-semibold text-muted">{n.group}</div>;
        const on = isOn(n.href);
        return <Link key={n.href} href={n.href} title={m ? n.label : undefined} aria-current={on ? "page" : undefined} className={cx("group relative flex h-9 items-center gap-3 rounded-md text-sm transition-colors", m ? "justify-center" : "px-3", on ? "bg-white font-semibold text-ink shadow-card" : "text-slate2 hover:bg-black/[.04] hover:text-ink")}>
          {on && <span className="absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-full bg-brand" />}
          <n.icon className={cx("h-[18px] w-[18px] shrink-0", on ? "text-brand" : "text-slate2 group-hover:text-ink")} strokeWidth={on ? 2.2 : 1.75} />{!m && <span className="truncate">{n.label}</span>}</Link>;
      })}</div>
      <div className={cx("flex items-center border-t border-line p-2", m ? "justify-center" : "justify-between")}>
        {!m && <span className="px-2 text-[11px] text-muted">SPIPL SI Tech</span>}
        <button onClick={toggleMini} className="hidden rounded-md p-2 text-slate2 hover:bg-black/[.05] lg:block" aria-label={m ? "Expand navigation" : "Collapse navigation"} title={m ? "Expand navigation" : "Collapse navigation"}>{m ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}</button>
      </div>
    </nav>);

  return (
    <Ctx.Provider value={{ schools, current, setCurrent, reload, user }}>
      <div className="min-h-screen bg-canvas">
        {/* Suite header */}
        <header className="fixed inset-x-0 top-0 z-30 flex h-12 items-center gap-1 bg-brand pr-2 text-white">
          <button onClick={() => (window.innerWidth < 1024 ? setOpen(o => !o) : toggleMini())} className="flex h-12 w-12 items-center justify-center hover:bg-white/10 active:bg-white/20" aria-label="Toggle navigation"><Waffle className="h-5 w-5" /></button>
          <Link href="/dashboard" className="flex items-center gap-2 rounded px-1.5 py-1 hover:bg-white/10"><Logo className="h-6 w-6" /><span className="text-base font-semibold">PaperCraft AI</span><span className="hidden border-l border-white/30 pl-2 text-sm font-normal text-white/85 md:inline">Assessment Studio</span></Link>
          <form onSubmit={e => { e.preventDefault(); router.push(`/exams?q=${encodeURIComponent(q)}`); }} className="relative mx-auto hidden w-full max-w-[468px] px-4 md:block">
            <Search className="pointer-events-none absolute left-7 top-1/2 h-4 w-4 -translate-y-1/2 text-brand" />
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search examinations" aria-label="Search examinations" className="h-8 w-full rounded-md border border-transparent bg-[#EBF3FC] pl-9 pr-3 text-sm text-ink placeholder:text-[#616161] transition-colors hover:bg-white focus:bg-white focus:outline-none focus-visible:outline-none" />
          </form>
          <div className="ml-auto flex items-center gap-0.5 md:ml-0">
            <select aria-label="Current school" value={current} onChange={e => setCurrent(e.target.value)} className="hidden h-8 max-w-[12rem] cursor-pointer truncate rounded-md border border-white/25 bg-white/10 pl-2.5 text-sm text-white hover:bg-white/20 focus:outline-none sm:block [&>option]:text-ink" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath d='M2.5 4.5 6 8l3.5-3.5' fill='none' stroke='white' stroke-width='1.2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\")" }}><option value="">All schools</option>{schools.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}</select>
            <div ref={bellRef} className="relative">
              <button onClick={openBell} className={cx("relative flex h-12 w-12 items-center justify-center hover:bg-white/10", bell && "bg-white/20")} aria-label="Notifications" aria-expanded={bell}><Bell className="h-[18px] w-[18px]" />{notes.unread > 0 && <span className="absolute right-2 top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold ring-2 ring-brand">{notes.unread}</span>}</button>
              {bell && <div className="absolute right-0 top-[calc(100%+4px)] z-40 w-[360px] max-w-[92vw] animate-pop-in overflow-hidden rounded-lg bg-white text-ink shadow-xl">
                <div className="flex items-center justify-between px-4 pb-2 pt-3"><span className="text-base font-semibold">Notifications</span><button className="text-xs font-semibold text-brand hover:underline" onClick={() => api("/api/notifications", { method: "DELETE" }).then(loadNotes)}>Clear all</button></div>
                <ul className="max-h-96 overflow-y-auto pb-2">{notes.items.length === 0 ? <li className="flex flex-col items-center gap-2 px-4 py-10 text-center text-sm text-muted"><Bell className="h-8 w-8 text-[#C7C7C7]" />You&apos;re all caught up</li> : notes.items.map((n: any) => <li key={n._id}><Link href={n.href || "#"} className="relative mx-2 flex gap-3 rounded-md px-3 py-2.5 hover:bg-canvas">{!n.read && <span className="absolute left-0.5 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-brand" />}<div className="min-w-0"><div className={cx("text-sm", !n.read && "font-semibold")}>{n.title}</div><div className="text-xs text-muted">{n.body}</div></div></Link></li>)}</ul></div>}
            </div>
            <div ref={meRef} className="relative">
              <button onClick={() => setMe(v => !v)} className={cx("flex h-12 items-center px-2 hover:bg-white/10", me && "bg-white/20")} aria-label="Account manager" aria-expanded={me}><span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E9F5FF] text-xs font-semibold text-brand-dark ring-2 ring-white/40">{initials(user?.name)}</span></button>
              {me && <div className="absolute right-0 top-[calc(100%+4px)] z-40 w-80 max-w-[92vw] animate-pop-in overflow-hidden rounded-lg bg-white text-ink shadow-xl">
                <div className="flex items-center justify-between px-4 py-2.5 text-xs"><span className="font-semibold text-slate2">PaperCraft AI</span><button onClick={logout} className="font-semibold text-brand hover:underline">Sign out</button></div>
                <div className="flex items-center gap-4 px-4 pb-4 pt-1"><span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-brand text-xl font-semibold text-white">{initials(user?.name)}</span><div className="min-w-0"><div className="truncate text-base font-semibold">{user?.name ?? "…"}</div><div className="truncate text-sm text-slate2">{user?.email}</div><span className="mt-1 inline-block rounded-full bg-brand-tint px-2 py-0.5 text-[11px] font-semibold text-brand">{user?.role === "admin" ? "Administrator" : "Teacher"}</span></div></div>
                <div className="border-t border-line bg-surface p-1">
                  <Link href="/settings" className="flex items-center gap-3 rounded-md px-3 py-2 text-sm hover:bg-black/[.04]"><SettingsIcon className="h-4 w-4 text-slate2" />Account settings</Link>
                  <Link href="/schools" className="flex items-center gap-3 rounded-md px-3 py-2 text-sm hover:bg-black/[.04]"><SchoolIcon className="h-4 w-4 text-slate2" />School profiles</Link>
                  <button onClick={logout} className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm hover:bg-black/[.04]"><LogOut className="h-4 w-4 text-slate2" />Sign out</button>
                </div></div>}
            </div>
          </div>
        </header>

        {/* Navigation pane */}
        <aside className={cx("fixed bottom-0 left-0 top-12 z-20 hidden border-r border-line bg-[#F0F0F0] transition-[width] duration-200 lg:block", mini ? "w-[60px]" : "w-64")}>{side(mini)}</aside>
        {open && <div className="fixed inset-0 top-12 z-40 lg:hidden"><div className="absolute inset-0 animate-fade-in bg-black/40" onClick={() => setOpen(false)} /><aside className="absolute inset-y-0 left-0 w-72 animate-slide-right bg-[#F0F0F0] shadow-xl"><button onClick={() => setOpen(false)} className="absolute right-2 top-3 rounded-md p-1.5 text-slate2 hover:bg-black/5" aria-label="Close navigation"><X className="h-4 w-4" /></button><div className="h-full pt-8">{side(false)}</div></aside></div>}

        <div className={cx("pt-12 transition-[padding] duration-200", mini ? "lg:pl-[60px]" : "lg:pl-64")}>
          <ol className="mx-auto flex max-w-[1600px] items-center gap-1 px-4 pt-4 text-[13px] text-muted sm:px-6">{crumbs.map((c, i) => <li key={c.href} className="flex min-w-0 items-center gap-1">{i > 0 && <ChevronRight className="h-3.5 w-3.5 shrink-0" />}{i === crumbs.length - 1 ? <span className="truncate font-semibold text-ink">{c.label}</span> : <Link href={c.href} className="truncate rounded px-1 py-0.5 hover:bg-black/[.05] hover:text-ink">{c.label}</Link>}</li>)}</ol>
          <main className="mx-auto max-w-[1600px] animate-fade-in px-4 pb-8 pt-3 sm:px-6">{children}</main>
        </div>
      </div>
    </Ctx.Provider>
  );
}
