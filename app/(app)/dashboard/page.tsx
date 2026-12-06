"use client";
import Link from "next/link"; import { useEffect, useState } from "react"; import { BookOpen, FilePlus2, FolderOpen, Library, School as SchoolIcon } from "lucide-react";
import { api } from "@/lib/client"; import QuotaNote from "@/components/QuotaNote"; import { Badge, Button, Card, Empty, PageHeader, Skeleton } from "@/components/ui";
export default function Dashboard() {
  const [d, setD] = useState<any>(null);
  useEffect(() => { Promise.all([api("/api/examinations?size=6&status=all"), api("/api/schools"), api("/api/sources"), api("/api/question-bank")]).then(([e, s, so, b]) => setD({ exams: e.items, total: e.total, schools: s.schools.length, sources: so.sources.length, bank: b.total })).catch(() => setD({ exams: [], total: 0, schools: 0, sources: 0, bank: 0 })); }, []);
  const stats = d ? [{ l: "Examinations", v: d.total, i: FolderOpen, h: "/exams" }, { l: "School profiles", v: d.schools, i: SchoolIcon, h: "/schools" }, { l: "Academic sources", v: d.sources, i: BookOpen, h: "/sources" }, { l: "Saved questions", v: d.bank, i: Library, h: "/question-bank" }] : [];
  return (<>
    <PageHeader title="Dashboard" sub="Teacher decides. AI assists. System validates. Teacher approves." actions={<Link href="/exams/new"><Button variant="primary"><FilePlus2 className="h-4 w-4" />Create question paper</Button></Link>} />
    <QuotaNote className="mb-4" />
    <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">{d ? stats.map(s => <Link key={s.l} href={s.h}><Card className="p-4 hover:border-accent"><s.i className="mb-2 h-4 w-4 text-accent" /><div className="text-2xl font-semibold text-navy">{s.v}</div><div className="text-xs text-muted">{s.l}</div></Card></Link>) : [0, 1, 2, 3].map(i => <Skeleton key={i} className="h-24" />)}</div>
    <Card><div className="flex items-center justify-between border-b border-line px-4 py-3"><h2 className="text-sm font-semibold text-navy">Recent examinations</h2><Link href="/exams" className="text-xs text-accent">View all</Link></div>
      {!d ? <div className="space-y-2 p-4">{[0, 1, 2].map(i => <Skeleton key={i} className="h-8" />)}</div> : d.exams.length === 0 ? <Empty icon={<FolderOpen className="h-8 w-8" />} title="No examinations yet" text="Create a school profile, add an academic source, then build your first paper." action={<Link href="/exams/new"><Button variant="primary">Create question paper</Button></Link>} /> :
        <ul className="divide-y divide-line">{d.exams.map((e: any) => <li key={e._id}><Link href={`/exams/${e._id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-canvas"><div className="min-w-0"><div className="truncate text-sm font-medium text-ink">{e.name}</div><div className="text-xs text-muted">{e.school?.name} · Std {e.standard} · {e.subject} · {e.maxMarks} marks</div></div><Badge tone={e.status === "final" ? "ok" : e.status === "archived" ? "neutral" : "warn"}>{e.status}</Badge></Link></li>)}</ul>}
    </Card></>);
}
