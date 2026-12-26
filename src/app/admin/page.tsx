"use client";
import{useEffect,useState}from"react";
import{AppShell}from"@/components/Shell";
import{kvGet,listReports}from"@/lib/store";
export default function Admin(){
 const[state,setState]=useState<any>(null);const[count,setCount]=useState(0);
 useEffect(()=>{(async()=>{const user:any=await kvGet("session",null);
  const r=await fetch("/api/admin/status",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({email:user?.email})});
  setState(await r.json());setCount((await listReports()).length)})()},[]);
 return<AppShell title="Admin">
  {!state?<p className="muted">Checking access…</p>
  :!state.configured?<div className="card p-6 max-w-2xl"><h2 className="font-bold">Admin not configured</h2>
    <p className="muted text-sm mt-2">Set <code>ADMIN_EMAILS</code> in the server environment (comma-separated) to enable admin access. There is no hardcoded admin account.</p></div>
  :!state.isAdmin?<div className="card p-6 max-w-2xl"><h2 className="font-bold">Access denied</h2>
    <p className="muted text-sm mt-2">Your signed-in email is not in the server-side admin list.</p></div>
  :<div className="space-y-4 max-w-3xl">
    <div className="grid sm:grid-cols-3 gap-4">
     {[["Saved scans (this browser)",count],["Auth mode","Local demo / Supabase-ready"],["AI","Server env key or built-in"]].map(([k,v])=>
      <div key={k} className="card p-5"><p className="text-xs muted">{k}</p><p className="font-bold mt-1">{v}</p></div>)}
    </div>
    <div className="card p-6"><h2 className="font-bold">Architecture</h2>
     <ul className="muted text-sm mt-3 space-y-2 list-disc pl-5">
      <li>Scanner modules run server-side with SSRF, rate and concurrency guards.</li>
      <li>Reports/domains/preferences: IndexedDB locally; Supabase tables plug in via env vars for multi-device sync.</li>
      <li>Licenses: key format + checksum validated client-side; production activation must verify server-side against the payment provider.</li>
      <li>Admin identity comes only from the ADMIN_EMAILS server variable — rotate it like a secret.</li>
     </ul></div></div>}
 </AppShell>;
}
