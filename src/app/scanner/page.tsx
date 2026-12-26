"use client";
import{useEffect,useState,Suspense}from"react";
import{useRouter,useSearchParams}from"next/navigation";
import{CheckCircle2,Loader2,Circle,XCircle}from"lucide-react";
import{AppShell}from"@/components/Shell";
import{saveReport}from"@/lib/store";
import{saveScanCloud}from"@/lib/cloud";
import{scoreFindings,counts,ScanResult}from"@/lib/scan";
const MODULES=[["tls","SSL / TLS & HTTPS redirect"],["headers","Security headers"],["dns","DNS records"],["cookies","Cookies"],["seo","SEO & mobile"],["links","Internal links"],["accessibility","Accessibility"]]as const;
function ScannerInner(){
 const params=useSearchParams();const router=useRouter();
 const[domain,setDomain]=useState(params.get("domain")||"");
 const[states,setStates]=useState<Record<string,string>>({});const[error,setError]=useState("");const[running,setRunning]=useState(false);
 async function scan(d:string){
  if(!d.trim()||running)return;setRunning(true);setError("");setStates({});
  const parts:any[]=[];
  try{for(const[mod]of MODULES){
    setStates(s=>({...s,[mod]:"running"}));
    const r=await fetch("/api/scan/module",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({domain:d,module:mod})});
    const data=await r.json();if(!r.ok)throw new Error(data.error||mod+" module failed");
    parts.push(data);setStates(s=>({...s,[mod]:"done"}));
   }
   const findings=parts.flatMap(p=>p.findings);const data=Object.assign({},...parts.map(p=>p.data));
   const{score,grade,categories}=scoreFindings(findings);
   const result:ScanResult={id:Math.random().toString(36).slice(2,10),url:data.url,finalUrl:data.finalUrl||data.url,domain:data.domain,
    scannedAt:new Date().toISOString(),status:data.status||0,responseMs:data.responseMs||0,pageBytes:data.pageBytes||0,redirects:data.redirects||0,
    httpsRedirect:data.httpsRedirect??null,score,grade,categories,findings,ssl:data.ssl||{valid:false},headers:data.headers||{},
    dns:data.dns||{A:[],AAAA:[],MX:[],NS:[],TXT:[],CAA:[]},cookies:data.cookies||[],
    seo:data.seo||{title:null,description:null,h1Count:0,canonical:null,ogTitle:null,robots:false,sitemap:false,viewport:false},
    links:data.links||{checked:0,broken:[],total:0},images:data.images||{total:0,missingAlt:0},counts:counts(findings)};
   await saveReport(result);const cloudId=await saveScanCloud(result).catch(()=>null);router.push("/reports/"+(cloudId||result.id));
  }catch(e:any){setError(e.message);setStates(s=>({...s,error:"1"}))}finally{setRunning(false)}
 }
 useEffect(()=>{const d=params.get("domain");if(d)scan(d)},[]);// eslint-disable-line
 return<AppShell title="Scanner">
  <form className="flex flex-col sm:flex-row gap-3 max-w-2xl" onSubmit={e=>{e.preventDefault();scan(domain)}}>
   <input className="input flex-1 !py-4" value={domain} onChange={e=>setDomain(e.target.value)} placeholder="yoursite.com" aria-label="Domain"/>
   <button disabled={running} className="btn rounded-2xl px-8 py-4">{running?"Scanning…":"Start scan"}</button></form>
  {error&&<p className="mt-4 text-red-300 bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 max-w-2xl">{error}</p>}
  <div className="card p-6 mt-6 max-w-2xl"><h2 className="font-bold mb-4">Scan modules</h2>
   <div className="space-y-3">{MODULES.map(([mod,label])=>{const st=states[mod];return(
    <div key={mod} className="flex items-center gap-3">
     {st==="done"?<CheckCircle2 className="w-5 h-5 text-emerald-400"/>:st==="running"?<Loader2 className="w-5 h-5 text-cyan2 animate-spin"/>:<Circle className="w-5 h-5 muted"/>}
     <span className={st?"":"muted"}>{label}</span>
     <span className="ml-auto text-sm muted">{st==="done"?"Complete":st==="running"?"Scanning…":"Waiting"}</span></div>)})}
   </div>
   <div className="h-2 rounded-full mt-5" style={{background:"var(--line)"}}>
    <div className="h-full rounded-full bg-gradient-to-r from-electric to-cyan2 transition-all" style={{width:(Object.values(states).filter(s=>s==="done").length/MODULES.length*100)+"%"}}/></div>
   <p className="text-xs muted mt-3">Progress is real: each module completes its live checks before the next starts. Passive checks only.</p>
  </div></AppShell>;
}
export default function Scanner(){return<Suspense><ScannerInner/></Suspense>}
