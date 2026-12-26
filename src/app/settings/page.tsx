"use client";
import{useEffect,useState}from"react";
import{AppShell,useTheme}from"@/components/Shell";
import{kvGet,kvSet,listReports}from"@/lib/store";
import{validateLicenseKey,PLANS}from"@/lib/license";
export default function Settings(){
 const{theme,toggle}=useTheme();const[user,setUser]=useState<any>(null);
 const[brand,setBrand]=useState({company:"",footer:""});const[ai,setAi]=useState({enabled:true,model:"gemini-3.5-flash-lite"});
 const[key,setKey]=useState("");const[msg,setMsg]=useState("");
 useEffect(()=>{(async()=>{setUser(await kvGet("session",null));setBrand(await kvGet("branding",{company:"",footer:""}));
  setAi(await kvGet("ai",{enabled:true,model:"gemini-3.5-flash-lite"}))})()},[]);
 return<AppShell title="Settings"><div className="space-y-4 max-w-3xl">
  <section className="card p-6"><h2 className="font-bold text-lg">Profile</h2>
   {user?<p className="muted text-sm mt-2">{user.name} · {user.email} <span className="text-cyan2">(local demo account)</span></p>
    :<p className="muted text-sm mt-2">Not signed in. <a className="text-cyan2 underline" href="/login">Login</a></p>}
   {user&&<button className="card rounded-lg px-4 py-2 text-sm mt-4" onClick={async()=>{await kvSet("session",null);location.href="/"}}>Sign out</button>}</section>
  <section className="card p-6"><h2 className="font-bold text-lg">Appearance</h2>
   <button onClick={toggle} className="btn rounded-lg px-4 py-2 text-sm mt-3">Switch to {theme==="dark"?"light":"dark"} theme</button>
   <p className="muted text-xs mt-2">Preference is saved on this device.</p></section>
  <section className="card p-6"><h2 className="font-bold text-lg">AI explanations</h2>
   <label className="flex items-center gap-3 mt-3 text-sm"><input type="checkbox" checked={ai.enabled}
    onChange={e=>{const v={...ai,enabled:e.target.checked};setAi(v);kvSet("ai",v)}}/>Enable AI explanations when a server key is configured</label>
   <input className="input mt-3" value={ai.model} aria-label="AI model name"
    onChange={e=>{const v={...ai,model:e.target.value};setAi(v);kvSet("ai",v)}}/>
   <p className="muted text-xs mt-2">The API key itself lives only in the server environment (GEMINI_API_KEY) — never enter it here. Without it, built-in explanations are used. AI never changes scores.</p></section>
  <section className="card p-6"><h2 className="font-bold text-lg">Report branding</h2>
   <input className="input mt-3" placeholder="Company name on reports" value={brand.company}
    onChange={e=>{const v={...brand,company:e.target.value};setBrand(v);kvSet("branding",v)}}/>
   <input className="input mt-3" placeholder="Report footer note" value={brand.footer}
    onChange={e=>{const v={...brand,footer:e.target.value};setBrand(v);kvSet("branding",v)}}/></section>
  <section className="card p-6"><h2 className="font-bold text-lg">License</h2>
   <div className="flex gap-3 mt-3"><input className="input flex-1" placeholder="SCP-DEV-XXXX-XXXX-XXXX" value={key} onChange={e=>setKey(e.target.value)}/>
   <button className="btn rounded-xl px-5" onClick={async()=>{const v=validateLicenseKey(key);
    if(v.valid&&v.plan){await kvSet("license",{plan:v.plan,key,activatedAt:new Date().toISOString(),domains:PLANS[v.plan].domains});
     setMsg(`Activated ${PLANS[v.plan].name} plan on this device. (Production activation is server-verified.)`)}
    else setMsg(v.reason)}}>Activate</button></div>
   {msg&&<p className="text-sm mt-3 text-cyan2">{msg}</p>}</section>
  <section className="card p-6"><h2 className="font-bold text-lg">Data & privacy</h2>
   <p className="muted text-sm mt-2">Scan history, domains and preferences are stored only in this browser (IndexedDB). Scans fetch the target site from our server; no account data is sent to scanned sites.</p>
   <div className="flex flex-wrap gap-3 mt-4">
    <button className="card rounded-lg px-4 py-2 text-sm" onClick={async()=>{
     const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(await listReports(),null,2)],{type:"application/json"}));
     a.download="sitecheck-data.json";a.click()}}>Export my data</button>
    <button className="rounded-lg px-4 py-2 text-sm bg-red-500/15 text-red-300 border border-red-500/40" onClick={async()=>{
     if(confirm("Delete all local SiteCheck Pro data on this device?")){localStorage.clear();indexedDB.deleteDatabase("sitecheck-pro");location.href="/"}}}>Delete all local data</button>
   </div></section>
 </div></AppShell>;
}
