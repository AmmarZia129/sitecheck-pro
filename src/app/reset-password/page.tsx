"use client";
import{useState}from"react";import Link from"next/link";
import{Nav,Footer}from"@/components/Shell";
import{supabaseBrowser}from"@/lib/supabase/client";
export default function Reset(){
 const[pass,setPass]=useState("");const[msg,setMsg]=useState("");const[busy,setBusy]=useState(false);
 async function submit(e:any){e.preventDefault();const sb=supabaseBrowser();
  if(!sb){setMsg("Supabase is not configured.");return}
  if(pass.length<8){setMsg("Password must be at least 8 characters.");return}
  setBusy(true);const{error}=await sb.auth.updateUser({password:pass});setBusy(false);
  if(error)setMsg(error.message);else{setMsg("Password updated. Redirecting to dashboard…");setTimeout(()=>location.href="/dashboard",800)}}
 return<div className="min-h-screen flex flex-col"><Nav/><main className="flex-1 flex items-center justify-center px-4 py-14">
 <form onSubmit={submit} className="card p-8 w-full max-w-md"><h1 className="text-2xl font-extrabold">Set new password</h1>
 <input className="input mt-5" type="password" required placeholder="New password (min 8 characters)" value={pass} onChange={e=>setPass(e.target.value)}/>
 {msg&&<p className="text-sm mt-3 text-cyan2" role="status">{msg}</p>}
 <button disabled={busy} className="btn w-full rounded-xl py-3.5 mt-6 disabled:opacity-60">{busy?"Updating…":"Update password"}</button>
 <p className="text-sm muted mt-4 text-center"><Link className="text-cyan2" href="/login">Back to login</Link></p>
 </form></main><Footer/></div>}
