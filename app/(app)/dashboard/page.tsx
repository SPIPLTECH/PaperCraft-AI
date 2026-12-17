"use client";
import Link from "next/link"; import { useEffect, useState } from "react"; import { ArrowRight, BookOpen, FilePlus2, FileText, FolderOpen, LayoutTemplate, Library, School as SchoolIcon } from "lucide-react";
import { api, cx } from "@/lib/client"; import QuotaNote from "@/components/QuotaNote"; import { Badge, Button, Card, Empty, Skeleton } from "@/components/ui"; import { useShell } from "@/components/AppShell";
const greet = () => { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"; };
const QUICK = [
  { l: "New question paper", d: "Build from blueprint", i: FilePlus2, h: "/exams/new", c: "bg-[#0F6CBD]" },
  { l: "Add academic source", d: "Upload a textbook or notes", i: BookOpen, h: "/sources", c: "bg-[#107C10]" },
  { l: "Question bank", d: "Reuse saved questions", i: Library, h: "/question-bank", c: "bg-[#8764B8]" },
  { l: "Templates & rules", d: "Paper layouts and patterns", i: LayoutTemplate, h: "/templates", c: "bg-[#CA5010]" },
];
export default function Dashboard() {
  const { user } = useShell();
  const [d, setD] = useState<any>(null);
  useEffect(() => { Promise.all([api("/api/examinations?size=6&status=all"), api("/api/schools"), api("/api/sources"), api("/api/question-bank")]).then(([e, s, so, b]) => setD({ exams: e.items, total: e.total, schools: s.schools.length, sources: so.sources.length, bank: b.total })).catch(() => setD({ exams: [], total: 0, schools: 0, sources: 0, bank: 0 })); }, []);
  const stats = d ? [{ l: "Examinations", v: d.total, i: FolderOpen, h: "/exams", t: "text-[#0F6CBD] bg-[#EBF3FC]" }, { l: "School profiles", v: d.schools, i: SchoolIcon, h: "/schools", t: "text-[#CA5010] bg-[#FDF6F3]" }, { l: "Academic sources", v: d.sources, i: BookOpen, h: "/sources", t: "text-[#107C10] bg-[#F1FAF1]" }, { l: "Saved questions", v: d.bank, i: Library, h: "/question-bank", t: "text-[#8764B8] bg-[#F7F4FB]" }] : [];
  return (<>
    <section className="relative mb-6 overflow-hidden rounded-xl bg-gradient-to-br from-[#0F6CBD] via-[#1A73C8] to-[#0F548C] px-6 py-7 text-white shadow-card sm:px-8">
      <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-white/10" /><div className="pointer-events-none absolute -bottom-28 right-32 h-56 w-56 rounded-full bg-white/[.07]" />
      <div className="relative flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="text-[28px] font-semibold leading-tight">{greet()}{user?.name ? `, ${user.name.split(" ")[0]}` : ""}</h1><p className="mt-1 text-sm text-white/85">Teacher decides. AI assists. System validates. Teacher approves.</p></div>
        <Link href="/exams/new"><Button className="!border-transparent !bg-white !text-brand hover:!bg-[#EBF3FC]"><FilePlus2 className="h-4 w-4" />Create question paper</Button></Link>
      </div>
    </section>
    <QuotaNote className="mb-5" />
    <h2 className="mb-3 text-base font-semibold text-ink">Quick start</h2>
    <div className="mb-7 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">{QUICK.map(x => <Link key={x.l} href={x.h} className="group flex items-center gap-3 rounded-lg bg-white p-3 shadow-card transition-shadow hover:shadow-hover"><span className={cx("flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-white", x.c)}><x.i className="h-5 w-5" /></span><span className="min-w-0"><span className="block truncate text-sm font-semibold text-ink">{x.l}</span><span className="block truncate text-xs text-muted">{x.d}</span></span><ArrowRight className="ml-auto h-4 w-4 shrink-0 text-muted opacity-0 transition-opacity group-hover:opacity-100" /></Link>)}</div>
    <div className="mb-7 grid grid-cols-2 gap-3 lg:grid-cols-4">{d ? stats.map(s => <Link key={s.l} href={s.h}><Card className="flex items-center gap-4 p-4 hover:shadow-hover"><span className={cx("flex h-11 w-11 items-center justify-center rounded-full", s.t)}><s.i className="h-5 w-5" /></span><div><div className="text-2xl font-semibold leading-none text-ink">{s.v}</div><div className="mt-1 text-xs text-muted">{s.l}</div></div></Card></Link>) : [0, 1, 2, 3].map(i => <Skeleton key={i} className="h-[76px] rounded-lg" />)}</div>
    <Card><div className="flex items-center justify-between px-5 py-3.5"><h2 className="text-base font-semibold text-ink">Recent</h2><Link href="/exams" className="rounded px-1 text-[13px] font-semibold text-brand hover:underline">See all examinations</Link></div>
      {!d ? <div className="space-y-2 px-5 pb-4">{[0, 1, 2].map(i => <Skeleton key={i} className="h-10" />)}</div> : d.exams.length === 0 ? <Empty icon={<FolderOpen className="h-8 w-8" />} title="No examinations yet" text="Create a school profile, add an academic source, then build your first paper." action={<Link href="/exams/new"><Button variant="primary">Create question paper</Button></Link>} /> :
        <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-y border-line text-left text-xs text-muted"><th className="px-5 py-2 font-semibold">Name</th><th className="hidden px-3 py-2 font-semibold md:table-cell">School</th><th className="hidden px-3 py-2 font-semibold sm:table-cell">Subject</th><th className="px-5 py-2 text-right font-semibold">Status</th></tr></thead>
          <tbody>{d.exams.map((e: any) => <tr key={e._id} className="group border-b border-line/70 last:border-0 hover:bg-canvas"><td className="px-5 py-2.5"><Link href={`/exams/${e._id}`} className="flex items-center gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-brand-tint text-brand"><FileText className="h-4 w-4" /></span><span className="min-w-0"><span className="block truncate font-semibold text-ink group-hover:text-brand group-hover:underline">{e.name}</span><span className="block text-xs text-muted">Std {e.standard} · {e.maxMarks} marks</span></span></Link></td><td className="hidden truncate px-3 py-2.5 text-slate2 md:table-cell">{e.school?.name}</td><td className="hidden px-3 py-2.5 text-slate2 sm:table-cell">{e.subject}</td><td className="px-5 py-2.5 text-right"><Badge tone={e.status === "final" ? "ok" : e.status === "archived" ? "neutral" : "warn"}>{e.status}</Badge></td></tr>)}</tbody></table></div>}
    </Card></>);
}
