"use client";
import{useEffect,useState}from"react";
import Link from"next/link";
import{Trash2,Search}from"lucide-react";
import{AppShell,scoreColor}from"@/components/Shell";
import{listReports,deleteReport}from"@/lib/store";
import type{ScanResult}from"@/lib/scan";
export default function History(){
 const[reports,setReports]=useState<ScanResult[]>([]);const[q,setQ]=useState("");const[grade,setGrade]=useState("all");
 useEffect(()=>{listReports().then(setReports)},[]);
 const shown=reports.filter(r=>r.domain.includes(q.toLowerCase())&&(grade==="all"||r.grade===grade));
 return<AppShell title="Scan history">
  <div className="flex flex-col sm:flex-row gap-3 mb-5">
   <div className="flex items-center gap-2 card px-4 flex-1"><Search className="w-4 h-4 muted"/>
    <input className="bg-transparent outline-none py-3 w-full" placeholder="Search domain…" value={q} onChange={e=>setQ(e.target.value)}/></div>
   <select className="input sm:w-40" value={grade} onChange={e=>setGrade(e.target.value)} aria-label="Filter by grade">
    <option value="all">All grades</option>{["A","B","C","D","E","F"].map(g=><option key={g}>{g}</option>)}</select></div>
  {shown.length===0?<div className="card p-10 text-center muted">No saved scans match. <Link className="text-cyan2 underline" href="/scanner">Run a scan</Link></div>
  :<div className="card divide-y" style={{borderColor:"var(--line)"}}>{shown.map(r=>
   <div key={r.id} className="flex items-center gap-4 p-4">
    <span className="text-2xl font-extrabold w-14" style={{color:scoreColor(r.score)}}>{r.score}</span>
    <Link href={"/reports/"+r.id} className="flex-1 min-w-0"><b className="break-all">{r.domain}</b>
     <span className="muted text-xs block">{new Date(r.scannedAt).toLocaleString()} · Grade {r.grade} · {r.counts.critical} critical · {r.counts.warning} warnings</span></Link>
    <button aria-label={"Delete scan of "+r.domain} className="muted hover:text-red-400" onClick={async()=>{await deleteReport(r.id);setReports(await listReports())}}><Trash2 className="w-5 h-5"/></button>
   </div>)}</div>}
 </AppShell>;
}
