"use client";
import{useState}from"react";import Link from"next/link";
import{Nav,Footer}from"@/components/Shell";
import{supabaseBrowser}from"@/lib/supabase/client";import{siteUrl}from"@/lib/supabase/config";
export default function Forgot(){
 const[email,setEmail]=useState("");const[msg,setMsg]=useState("");const[busy,setBusy]=useState(false);
 async function submit(e:any){e.preventDefault();const sb=supabaseBrowser();
  if(!sb){setMsg("Password reset needs Supabase configured (local demo mode has no email).");return}
  setBusy(true);const{error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:siteUrl+"/auth/callback?next=/reset-password"});
  setBusy(false);setMsg(error?error.message:"Reset link sent. Check your email.");}
 return<div className="min-h-screen flex flex-col"><Nav/><main className="flex-1 flex items-center justify-center px-4 py-14">
 <form onSubmit={submit} className="card p-8 w-full max-w-md"><h1 className="text-2xl font-extrabold">Forgot password</h1>
 <p className="muted text-sm mt-2">Enter your account email and we will send a reset link.</p>
 <input className="input mt-5" type="email" required placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)}/>
 {msg&&<p className="text-sm mt-3 text-cyan2" role="status">{msg}</p>}
 <button disabled={busy} className="btn w-full rounded-xl py-3.5 mt-6 disabled:opacity-60">{busy?"Sending…":"Send reset link"}</button>
 <p className="text-sm muted mt-4 text-center"><Link className="text-cyan2" href="/login">Back to login</Link></p>
 </form></main><Footer/></div>}
