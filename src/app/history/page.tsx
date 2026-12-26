"use client";
import{useEffect,useState}from"react";
import Link from"next/link";
import{Trash2,Search}from"lucide-react";
import{AppShell,scoreColor}from"@/components/Shell";
import{listReports,deleteReport}from"@/lib/store";
import{listCloudRuns,deleteCloudRun}from"@/lib/cloud";
import{supabaseConfigured}from"@/lib/supabase/config";
import type{ScanResult}from"@/lib/scan";
export default function History(){
 const[reports,setReports]=useState<ScanResult[]>([]);const[q,setQ]=useState("");const[grade,setGrade]=useState("all");
 const[sort,setSort]=useState("newest");const[page,setPage]=useState(0);const[total,setTotal]=useState(0);const PAGE=10;
 async function load(){if(supabaseConfigured){const{runs,total}=await listCloudRuns({q,sort,page,pageSize:PAGE});setTotal(total);
   setReports(runs.map(r=>r.result?{...r.result,id:r.id}:({id:r.id,domain:r.domain,score:r.score,grade:r.grade,counts:r.counts,scannedAt:r.created_at}as ScanResult)))}
  else setReports(await listReports())}
 useEffect(()=>{const t=setTimeout(load,250);return()=>clearTimeout(t)},[q,sort,page]);// eslint-disable-line
 const shown=supabaseConfigured?reports.filter(r=>grade==="all"||r.grade===grade)
  :reports.filter(r=>r.domain.includes(q.toLowerCase())&&(grade==="all"||r.grade===grade))
   .sort((a,b)=>sort==="oldest"?a.scannedAt.localeCompare(b.scannedAt):sort==="score-desc"?b.score-a.score:sort==="score-asc"?a.score-b.score:b.scannedAt.localeCompare(a.scannedAt));
 return<AppShell title="Scan history">
  <div className="flex flex-col sm:flex-row gap-3 mb-5">
   <div className="flex items-center gap-2 card px-4 flex-1"><Search className="w-4 h-4 muted"/>
    <input className="bg-transparent outline-none py-3 w-full" placeholder="Search domain…" value={q} onChange={e=>setQ(e.target.value)}/></div>
   <select className="input sm:w-40" value={grade} onChange={e=>setGrade(e.target.value)} aria-label="Filter by grade">
    <option value="all">All grades</option>{["A","B","C","D","E","F"].map(g=><option key={g}>{g}</option>)}</select>
   <select className="input sm:w-44" value={sort} onChange={e=>{setSort(e.target.value);setPage(0)}} aria-label="Sort history">
    <option value="newest">Newest first</option><option value="oldest">Oldest first</option>
    <option value="score-desc">Highest score</option><option value="score-asc">Lowest score</option></select></div>
  {shown.length===0?<div className="card p-10 text-center muted">No saved scans match. <Link className="text-cyan2 underline" href="/scanner">Run a scan</Link></div>
  :<div className="card divide-y" style={{borderColor:"var(--line)"}}>{shown.map(r=>
   <div key={r.id} className="flex items-center gap-4 p-4">
    <span className="text-2xl font-extrabold w-14" style={{color:scoreColor(r.score)}}>{r.score}</span>
    <Link href={"/reports/"+r.id} className="flex-1 min-w-0"><b className="break-all">{r.domain}</b>
     <span className="muted text-xs block">{new Date(r.scannedAt).toLocaleString()} · Grade {r.grade} · {r.counts.critical} critical · {r.counts.warning} warnings</span></Link>
    <button aria-label={"Delete scan of "+r.domain} className="muted hover:text-red-400" onClick={async()=>{if(supabaseConfigured)await deleteCloudRun(r.id);await deleteReport(r.id);load()}}><Trash2 className="w-5 h-5"/></button>
   </div>)}</div>}
  {supabaseConfigured&&total>PAGE&&<div className="flex items-center gap-3 mt-5 text-sm">
   <button className="card rounded-xl px-4 py-2 disabled:opacity-50" disabled={page===0} onClick={()=>setPage(page-1)}>Previous</button>
   <span className="muted">Page {page+1} of {Math.ceil(total/PAGE)} · {total} checks</span>
   <button className="card rounded-xl px-4 py-2 disabled:opacity-50" disabled={(page+1)*PAGE>=total} onClick={()=>setPage(page+1)}>Next</button></div>}
 </AppShell>;
}
