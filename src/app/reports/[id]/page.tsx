"use client";
import{useEffect,useState}from"react";
import{useParams}from"next/navigation";
import Link from"next/link";
import{Printer,Download,FileJson,FileSpreadsheet,Sparkles,Lock,Network,Cookie}from"lucide-react";
import{AppShell,sevStyle,scoreColor}from"@/components/Shell";
import{getReport,listReports,kvGet}from"@/lib/store";
import{getCloudReport,listCloudRuns}from"@/lib/cloud";
import type{ScanResult,Severity,Category}from"@/lib/scan";
import{WEIGHTS}from"@/lib/scan";
function download(name:string,content:string,type:string){
 const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([content],{type}));a.download=name;a.click();}
export default function Report(){
 const{id}=useParams<{id:string}>();const[r,setR]=useState<ScanResult|null>(null);const[prev,setPrev]=useState<ScanResult|null>(null);
 const[filter,setFilter]=useState<Severity|"all">("all");const[ai,setAi]=useState("");const[brand,setBrand]=useState<any>({});
 useEffect(()=>{(async()=>{const rep=(await getReport(id))||(await getCloudReport(id).catch(()=>null));setR(rep);setBrand(await kvGet("branding",{}));
  if(rep){const all=await listReports();setPrev(all.find(x=>x.domain===rep.domain&&x.id!==rep.id&&x.scannedAt<rep.scannedAt)||null)}})()},[id]);
 if(!r)return<AppShell title="Report"><p className="muted">Loading report… (if it never appears, it may have been deleted from this browser)</p></AppShell>;
 const findings=r.findings.filter(f=>filter==="all"||f.severity===filter);
 const csv=["category,severity,title,evidence,fix",...r.findings.map(f=>[f.category,f.severity,f.title,f.evidence,f.fix].map(x=>'"'+String(x).replace(/"/g,'""')+'"').join(","))].join("\n");
 async function explain(body:any){setAi("Thinking…");
  const res=await fetch("/api/ai/explain",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)});
  const d=await res.json();setAi(d.text+(d.source==="built-in"?" (built-in explanation)":""));}
 return<AppShell title={"Report — "+r.domain}>
  <div className="space-y-5">
   <div className="card p-6 flex flex-col md:flex-row items-center gap-8">
    <div className="relative w-[200px] h-[200px] shrink-0">
     <svg viewBox="0 0 200 200" className="w-full h-full -rotate-90"><circle cx="100" cy="100" r="84" fill="none" stroke="var(--line)" strokeWidth="14"/>
     <circle cx="100" cy="100" r="84" fill="none" stroke={scoreColor(r.score)} strokeWidth="14" strokeLinecap="round" strokeDasharray={528} strokeDashoffset={528*(1-r.score/100)}/></svg>
     <div className="absolute inset-0 flex flex-col items-center justify-center"><span className="text-6xl font-extrabold">{r.score}</span>
     <span className="muted text-sm">/100 · Grade <b style={{color:scoreColor(r.score)}}>{r.grade}</b></span></div></div>
    <div className="flex-1 w-full">
     {brand.company&&<p className="text-cyan2 font-bold">{brand.company}</p>}
     <h2 className="text-2xl font-bold break-all">{r.domain}</h2>
     <p className="muted text-sm break-all">{r.finalUrl} · HTTP {r.status} · {new Date(r.scannedAt).toLocaleString()}</p>
     {prev&&<p className="text-sm mt-2">Previous scan: <b style={{color:scoreColor(prev.score)}}>{prev.score}</b> → now <b style={{color:scoreColor(r.score)}}>{r.score}</b>
      <span className={r.score>=prev.score?"text-emerald-400":"text-red-400"}> ({r.score-prev.score>=0?"+":""}{r.score-prev.score})</span>
      <Link className="text-cyan2 underline ml-2" href={"/reports/"+prev.id}>view previous</Link></p>}
     <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
      {[["Response",r.responseMs+" ms"],["Page size",Math.round(r.pageBytes/1024)+" KB"],["Critical",r.counts.critical],["Warnings",r.counts.warning],
        ["Passed",r.counts.pass],["Links checked",r.links.checked],["Broken links",r.links.broken.length],["Redirects",r.redirects]].map(([k,v])=>
       <div key={k as string} className="card !rounded-xl p-3"><p className="text-xs muted">{k}</p><p className="text-xl font-bold">{v}</p></div>)}
     </div>
     <div className="no-print flex flex-wrap gap-2 mt-5">
      <button onClick={()=>window.print()} className="btn rounded-xl px-4 py-2.5 inline-flex gap-2 items-center"><Printer className="w-4 h-4"/>PDF / Print</button>
      <button onClick={()=>download(r.domain+"-report.json",JSON.stringify(r,null,2),"application/json")} className="card rounded-xl px-4 py-2.5 inline-flex gap-2 items-center"><FileJson className="w-4 h-4"/>JSON</button>
      <button onClick={()=>download(r.domain+"-findings.csv",csv,"text/csv")} className="card rounded-xl px-4 py-2.5 inline-flex gap-2 items-center"><FileSpreadsheet className="w-4 h-4"/>CSV</button>
      <button onClick={()=>explain({summary:{score:r.score,grade:r.grade,critical:r.counts.critical,warning:r.counts.warning,domain:r.domain}})} className="card rounded-xl px-4 py-2.5 inline-flex gap-2 items-center"><Sparkles className="w-4 h-4 text-cyan2"/>Executive summary</button>
     </div>
     {ai&&<p className="mt-4 text-sm card !rounded-xl p-4">{ai}</p>}
    </div></div>

   <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
    {(Object.keys(r.categories)as Category[]).map(c=>{const s=r.categories[c];return(
     <div key={c} className="card p-5"><div className="flex justify-between"><b>{c}</b><span className="text-2xl font-extrabold" style={{color:scoreColor(s)}}>{s}</span></div>
      <div className="h-2 rounded-full mt-3" style={{background:"var(--line)"}}><div className="h-full rounded-full" style={{width:s+"%",background:scoreColor(s)}}/></div>
      <p className="text-xs muted mt-2">Weight {WEIGHTS[c]}% of total score</p></div>)})}
   </div>

   <div className="card p-6"><div className="flex flex-wrap gap-2 items-center"><h3 className="text-xl font-bold mr-auto">Findings</h3>
    {(["all","critical","warning","pass","notice"]as const).map(f=>
     <button key={f} onClick={()=>setFilter(f)} className={`no-print px-3 py-1.5 rounded-full text-sm border line ${filter===f?"btn !border-transparent":""}`}>{f==="all"?"All":sevStyle[f].label} ({f==="all"?r.findings.length:r.counts[f]})</button>)}
   </div>
   <div className="mt-4 space-y-3">{findings.map(f=>{const S=sevStyle[f.severity];return(
    <div key={f.id+f.title} className="card !rounded-xl p-4">
     <div className="flex flex-wrap items-center gap-2">
      <span className="px-2.5 py-1 rounded-full text-xs font-bold" style={{color:S.c,background:S.bg}}>{S.label}</span>
      <b>{f.title}</b><span className="muted text-xs">· {f.category}</span>
      <button onClick={()=>explain({finding:f})} className="no-print ml-auto text-xs text-cyan2 inline-flex gap-1 items-center"><Sparkles className="w-3.5 h-3.5"/>Explain</button></div>
     <p className="text-sm muted mt-2">{f.detail}</p>
     <p className="text-sm mt-2"><span className="muted">Evidence:</span> <code className="break-all">{f.evidence}</code></p>
     <p className="text-sm mt-1"><span className="muted">Why it matters:</span> {f.why}</p>
     {f.severity!=="pass"&&<p className="text-sm text-cyan2 mt-1">Fix: {f.fix}</p>}
     <a href={f.reference} target="_blank" rel="noreferrer" className="text-xs text-cyan2 underline">Reference</a>
    </div>)})}</div></div>

   <div className="grid md:grid-cols-3 gap-4">
    <div className="card p-5"><h4 className="font-bold flex gap-2"><Lock className="w-5 h-5 text-cyan2"/>SSL</h4>
     <dl className="text-sm mt-3 space-y-1.5">
      <div className="flex justify-between"><dt className="muted">Status</dt><dd>{r.ssl.valid?"Valid ✓":"Unverified"}</dd></div>
      <div className="flex justify-between"><dt className="muted">Protocol</dt><dd>{r.ssl.protocol||"—"}</dd></div>
      <div className="flex justify-between gap-3"><dt className="muted">Issuer</dt><dd className="text-right">{r.ssl.issuer||"—"}</dd></div>
      <div className="flex justify-between"><dt className="muted">Expires</dt><dd>{r.ssl.expiresAt?new Date(r.ssl.expiresAt).toLocaleDateString():"—"}{r.ssl.daysLeft!==undefined?` (${r.ssl.daysLeft}d)`:""}</dd></div>
      <div className="flex justify-between"><dt className="muted">HTTP→HTTPS</dt><dd>{r.httpsRedirect===null?"Unknown":r.httpsRedirect?"Yes ✓":"No ✗"}</dd></div></dl></div>
    <div className="card p-5 md:col-span-2"><h4 className="font-bold flex gap-2"><Network className="w-5 h-5 text-cyan2"/>DNS records</h4>
     <div className="overflow-x-auto mt-3"><table className="w-full text-sm"><tbody>
      {(Object.entries(r.dns)as [string,string[]][]).map(([k,v])=>
       <tr key={k} className="border-b line"><td className="py-2 pr-4 font-bold">{k}</td>
       <td className="py-2 break-all">{v.length?v.join(" · "):<span className="muted">— none —</span>}</td></tr>)}
     </tbody></table></div></div>
   </div>
   <div className="card p-5"><h4 className="font-bold flex gap-2"><Cookie className="w-5 h-5 text-cyan2"/>Cookies</h4>
    {r.cookies.length?<div className="overflow-x-auto mt-3"><table className="w-full text-sm"><thead><tr className="text-left muted"><th className="py-2">Name</th><th>Secure</th><th>HttpOnly</th><th>SameSite</th></tr></thead>
     <tbody>{r.cookies.map(c=><tr key={c.name} className="border-t line"><td className="py-2">{c.name}</td><td>{c.secure?"✓":"✗"}</td><td>{c.httpOnly?"✓":"✗"}</td><td>{c.sameSite||"—"}</td></tr>)}</tbody></table></div>
    :<p className="text-sm muted mt-2">No cookies set on the homepage response. Limitation: cookies set later by scripts or after login are not visible to this passive check.</p>}
   </div>
   <p className="text-xs muted">Passive checks only. This report cannot guarantee the website is secure or compliant.</p>
  </div></AppShell>;
}
