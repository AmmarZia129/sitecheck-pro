"use client";
import{useEffect,useState}from"react";
import{AppShell,scoreColor}from"@/components/Shell";
import{supabaseConfigured}from"@/lib/supabase/config";
export default function Admin(){
 const[data,setData]=useState<any>(null);const[error,setError]=useState("");const[q,setQ]=useState("");const[msg,setMsg]=useState("");
 async function load(query=""){
  if(!supabaseConfigured){setError("Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY, run the migration, and set your profile role to 'admin'.");return}
  const r=await fetch("/api/admin/overview"+(query?"?q="+encodeURIComponent(query):""));
  const d=await r.json();
  if(!r.ok){setError(d.error||"Admin access required");setData(null);return}
  setError("");setData(d);}
 useEffect(()=>{load()},[]);// eslint-disable-line
 async function act(action:string,targetId:string,value:string){
  const r=await fetch("/api/admin/overview",{method:"POST",headers:{"content-type":"application/json"},
   body:JSON.stringify({action,targetId,value})});
  const d=await r.json();setMsg(r.ok?"Saved and written to audit log.":(d.error||"Failed"));if(r.ok)load(q);}
 return<AppShell title="Admin">
  {error?<div className="card p-6 max-w-2xl"><h2 className="font-bold">Admin unavailable</h2>
   <p className="muted text-sm mt-2">{error}</p>
   <p className="muted text-sm mt-2">Access is restricted on the server by your profile role — hiding this tab is not the security boundary.</p></div>
  :!data?<p className="muted">Loading admin data…</p>
  :<div className="space-y-5">
   <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
    {[["Total users",data.totalUsers],["Total checks",data.totalChecks],
      ["Recent checks shown",data.recentChecks.length],["Audit entries shown",data.activity.length]].map(([k,v])=>
     <div key={k as string} className="card p-5"><p className="text-xs muted">{k}</p><p className="text-3xl font-extrabold mt-1">{v}</p></div>)}
   </div>
   {msg&&<p className="text-sm text-cyan2" role="status">{msg}</p>}
   <div className="card p-6"><h2 className="font-bold mb-3">Users</h2>
    <form className="flex gap-2 mb-4" onSubmit={e=>{e.preventDefault();load(q)}}>
     <input className="input flex-1" placeholder="Search by email…" value={q} onChange={e=>setQ(e.target.value)}/>
     <button className="btn rounded-xl px-5">Search</button></form>
    <div className="overflow-x-auto"><table className="w-full text-sm min-w-[640px]">
     <thead><tr className="text-left muted"><th className="py-2">User</th><th>Role</th><th>Status</th><th>Registered</th><th>Actions</th></tr></thead>
     <tbody>{data.users.map((u:any)=><tr key={u.id} className="border-t line">
      <td className="py-2.5"><b>{u.display_name||"—"}</b><span className="muted block">{u.email}</span></td>
      <td>{u.role}</td><td>{u.status}</td><td className="muted">{new Date(u.created_at).toLocaleDateString()}</td>
      <td><div className="flex gap-2 flex-wrap">
       <button className="card rounded-lg px-3 py-1.5" onClick={()=>act("set-status",u.id,u.status==="active"?"suspended":"active")}>{u.status==="active"?"Suspend":"Activate"}</button>
       <button className="card rounded-lg px-3 py-1.5" onClick={()=>act("set-role",u.id,u.role==="admin"?"user":"admin")}>{u.role==="admin"?"Make user":"Make admin"}</button>
      </div></td></tr>)}</tbody></table></div>
    <p className="text-xs muted mt-3">Passwords and auth tokens are never shown.</p></div>
   <div className="grid lg:grid-cols-2 gap-4">
    <div className="card p-6"><h2 className="font-bold mb-3">Recent check activity</h2>
     {data.recentChecks.length?data.recentChecks.map((c:any)=><div key={c.id} className="flex justify-between py-2 border-b line last:border-0 text-sm">
      <span className="break-all">{c.domain}<span className="muted block text-xs">{new Date(c.created_at).toLocaleString()}</span></span>
      <b style={{color:scoreColor(c.score)}}>{c.score} · {c.grade}</b></div>)
      :<p className="muted text-sm">No checks yet.</p>}</div>
    <div className="card p-6"><h2 className="font-bold mb-3">Admin audit log</h2>
     {data.activity.length?data.activity.map((a:any)=><div key={a.id} className="py-2 border-b line last:border-0 text-sm">
      <b>{a.action}</b> <span className="muted">{JSON.stringify(a.detail)} · {new Date(a.created_at).toLocaleString()}</span></div>)
      :<p className="muted text-sm">No admin changes yet.</p>}</div>
   </div></div>}
 </AppShell>;
}
