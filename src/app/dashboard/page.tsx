"use client";
import{useEffect,useState}from"react";
import Link from"next/link";
import{AppShell,sevStyle,scoreColor}from"@/components/Shell";
import{listReports}from"@/lib/store";
import{currentProfile,listCloudRuns}from"@/lib/cloud";
import{supabaseConfigured}from"@/lib/supabase/config";
import type{ScanResult}from"@/lib/scan";
export default function Dashboard(){
 const[reports,setReports]=useState<ScanResult[]|null>(null);const[domain,setDomain]=useState("");const[account,setAccount]=useState<any>(null);
 useEffect(()=>{(async()=>{
  if(supabaseConfigured){const cp=await currentProfile();setAccount(cp);
   const{runs}=await listCloudRuns({pageSize:50});
   const cloud=runs.map(r=>r.result?{...r.result,id:r.id}:null).filter(Boolean)as ScanResult[];
   const local=await listReports();
   const seen=new Set(cloud.map(r=>r.domain+r.scannedAt));
   setReports([...cloud,...local.filter(r=>!seen.has(r.domain+r.scannedAt))].sort((a,b)=>b.scannedAt.localeCompare(a.scannedAt)));return}
  setReports(await listReports())})()},[]);
 if(!reports)return<AppShell title="Dashboard"><p className="muted">Loading your saved scans…</p></AppShell>;
 const avg=reports.length?Math.round(reports.reduce((a,r)=>a+r.score,0)/reports.length):0;
 const passed=reports.reduce((a,r)=>a+r.counts.pass,0),warnings=reports.reduce((a,r)=>a+r.counts.warning,0),failed=reports.reduce((a,r)=>a+r.counts.critical,0);
 const recentFindings=reports.flatMap(r=>r.findings.filter(f=>f.severity==="critical"||f.severity==="warning").map(f=>({...f,domain:r.domain,rid:r.id}))).slice(0,6);
 const byDomain=new Map<string,ScanResult[]>();reports.forEach(r=>byDomain.set(r.domain,[...(byDomain.get(r.domain)||[]),r]));
 return<AppShell title="Dashboard">
  {supabaseConfigured&&account&&<div className="card p-5 mb-6 flex flex-wrap gap-x-8 gap-y-2 text-sm">
   <span><span className="muted">Account</span><br/><b>{account.profile?.display_name||account.user.email}</b></span>
   <span><span className="muted">Email</span><br/><b>{account.user.email}</b></span>
   <span><span className="muted">Verification</span><br/><b className={account.user.email_confirmed_at?"text-emerald-400":"text-amber-300"}>{account.user.email_confirmed_at?"Verified":"Not verified"}</b></span>
   <span><span className="muted">Role</span><br/><b>{account.profile?.role||"user"}</b></span></div>}
  {!supabaseConfigured&&<p className="text-xs muted mb-4">Local demo mode — connect Supabase env vars for accounts and cloud history.</p>}
  <form className="flex flex-col sm:flex-row gap-3 max-w-2xl mb-6" onSubmit={e=>{e.preventDefault();if(domain.trim())location.href="/scanner?domain="+encodeURIComponent(domain)}}>
   <input className="input flex-1 !py-3.5" value={domain} onChange={e=>setDomain(e.target.value)} placeholder="Quick scan — yoursite.com" aria-label="Quick scan domain"/>
   <button className="btn rounded-2xl px-7 py-3.5">Scan</button></form>
  {reports.length===0?<div className="card p-10 text-center"><p className="text-xl font-bold">No scans yet</p>
   <p className="muted mt-2">Run your first scan and your real results will appear here.</p>
   <Link href="/scanner?domain=example.com" className="btn rounded-xl px-6 py-3 inline-block mt-5">Try sample scan</Link></div>
  :<div className="space-y-5">
   <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
    {[["Total scans",reports.length],["Average score",avg],["Passed checks",passed],["Warnings",warnings],["Critical",failed]].map(([k,v])=>
     <div key={k as string} className="card p-5"><p className="text-xs muted">{k}</p><p className="text-3xl font-extrabold mt-1">{v}</p></div>)}
   </div>
   <div className="card p-6"><h2 className="font-bold mb-4">Score history</h2>
    <div className="flex items-end gap-2 h-36">{[...reports].reverse().slice(-14).map(r=>
     <Link key={r.id} href={"/reports/"+r.id} title={`${r.domain} · ${r.score}`} className="flex-1 rounded-t-lg min-w-[14px]" style={{height:Math.max(8,r.score)+"%",background:scoreColor(r.score)}}/>)}</div>
    <p className="text-xs muted mt-2">Each bar is a saved scan — click to open its report.</p></div>
   <div className="grid lg:grid-cols-2 gap-4">
    <div className="card p-6"><h2 className="font-bold mb-3">Recent scans</h2>
     {reports.slice(0,6).map(r=><Link key={r.id} href={"/reports/"+r.id} className="flex justify-between py-2.5 border-b line last:border-0">
      <span className="break-all">{r.domain}<span className="muted text-xs block">{new Date(r.scannedAt).toLocaleString()}</span></span>
      <b style={{color:scoreColor(r.score)}}>{r.score} · {r.grade}</b></Link>)}</div>
    <div className="card p-6"><h2 className="font-bold mb-3">Recent findings needing attention</h2>
     {recentFindings.length?recentFindings.map((f,i)=><Link key={i} href={"/reports/"+f.rid} className="flex gap-2 py-2.5 border-b line last:border-0 text-sm">
      <span className="px-2 py-0.5 rounded-full text-xs font-bold h-fit" style={{color:sevStyle[f.severity].c,background:sevStyle[f.severity].bg}}>{sevStyle[f.severity].label}</span>
      <span>{f.title}<span className="muted block">{f.domain}</span></span></Link>)
      :<p className="muted text-sm">No critical or warning findings in saved scans.</p>}</div>
   </div>
   <div className="card p-6"><h2 className="font-bold mb-3">Domain comparison</h2>
    {[...byDomain.entries()].map(([d,rs])=><div key={d} className="flex justify-between py-2.5 border-b line last:border-0 text-sm">
     <span>{d}</span><span className="muted">{rs.length} scan(s) · latest <b style={{color:scoreColor(rs[0].score)}}>{rs[0].score}</b>
     {rs[1]&&<> · previous {rs[1].score} ({rs[0].score-rs[1].score>=0?"+":""}{rs[0].score-rs[1].score})</>}</span></div>)}
   </div></div>}
 </AppShell>;
}
