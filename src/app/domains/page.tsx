"use client";
import{useEffect,useState}from"react";
import Link from"next/link";
import{Trash2,Plus}from"lucide-react";
import{AppShell,scoreColor}from"@/components/Shell";
import{kvGet,kvSet,listReports}from"@/lib/store";
import{normalizeDomain,ScanResult}from"@/lib/scan";
import{canAddDomain,License}from"@/lib/license";
export default function Domains(){
 const[domains,setDomains]=useState<string[]>([]);const[input,setInput]=useState("");const[reports,setReports]=useState<ScanResult[]>([]);
 const[license,setLicense]=useState<License>({plan:"free",key:null,activatedAt:null,domains:1});const[msg,setMsg]=useState("");
 useEffect(()=>{(async()=>{setDomains(await kvGet("domains",[]));setReports(await listReports());
  setLicense(await kvGet("license",{plan:"free",key:null,activatedAt:null,domains:1}))})()},[]);
 async function add(){const n=normalizeDomain(input);if(!n){setMsg("Enter a valid public domain.");return}
  const d=new URL(n).hostname;if(domains.includes(d)){setMsg("Already saved.");return}
  if(!canAddDomain(license,domains.length)){setMsg(`Your ${license.plan} plan allows ${license.domains} saved domain(s). Upgrade on the Pricing page.`);return}
  const next=[...domains,d];setDomains(next);await kvSet("domains",next);setInput("");setMsg("");}
 return<AppShell title="Domains">
  <form className="flex gap-3 max-w-xl" onSubmit={e=>{e.preventDefault();add()}}>
   <input className="input flex-1" value={input} onChange={e=>setInput(e.target.value)} placeholder="yoursite.com" aria-label="Domain to save"/>
   <button className="btn rounded-xl px-5 inline-flex items-center gap-2"><Plus className="w-4 h-4"/>Add</button></form>
  {msg&&<p className="text-amber-300 text-sm mt-3">{msg}</p>}
  <p className="muted text-sm mt-3">Plan: <b className="capitalize">{license.plan}</b> · {domains.length}/{license.domains===Infinity?"∞":license.domains} saved domains</p>
  <div className="grid sm:grid-cols-2 gap-4 mt-6">
   {domains.map(d=>{const rs=reports.filter(r=>r.domain===d);return(
    <div key={d} className="card p-5"><div className="flex justify-between gap-3"><b className="break-all">{d}</b>
     <button aria-label={"Remove "+d} className="muted hover:text-red-400" onClick={async()=>{const n=domains.filter(x=>x!==d);setDomains(n);await kvSet("domains",n)}}><Trash2 className="w-5 h-5"/></button></div>
     {rs.length?<p className="text-sm muted mt-2">Latest <b style={{color:scoreColor(rs[0].score)}}>{rs[0].score} ({rs[0].grade})</b>
      {rs[1]&&<> · previous {rs[1].score} ({rs[0].score-rs[1].score>=0?"+":""}{rs[0].score-rs[1].score})</>} · {rs.length} scan(s)</p>
      :<p className="text-sm muted mt-2">Not scanned yet.</p>}
     <div className="flex gap-2 mt-4"><Link href={"/scanner?domain="+d} className="btn rounded-lg px-4 py-2 text-sm">Scan now</Link>
      {rs[0]&&<Link href={"/reports/"+rs[0].id} className="card rounded-lg px-4 py-2 text-sm">Latest report</Link>}</div></div>)})}
   {domains.length===0&&<p className="muted">No saved domains yet — add one above.</p>}
  </div></AppShell>;
}
