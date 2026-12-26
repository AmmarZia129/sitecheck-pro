"use client";
import{useEffect,useState}from"react";import Link from"next/link";
import{Nav,Footer}from"@/components/Shell";
import{supabaseBrowser}from"@/lib/supabase/client";import{siteUrl}from"@/lib/supabase/config";
export default function Verify(){
 const[email,setEmail]=useState("");const[msg,setMsg]=useState("");const[busy,setBusy]=useState(false);
 useEffect(()=>{supabaseBrowser()?.auth.getUser().then(({data})=>{
  if(data.user?.email_confirmed_at)location.href="/dashboard";
  if(data.user?.email)setEmail(data.user.email)})},[]);
 async function resend(){const sb=supabaseBrowser();if(!sb||!email)return;setBusy(true);
  const{error}=await sb.auth.resend({type:"signup",email,options:{emailRedirectTo:siteUrl+"/auth/callback?next=/dashboard"}});
  setBusy(false);setMsg(error?error.message:"Verification email resent. Check your inbox.");}
 return<div className="min-h-screen flex flex-col"><Nav/><main className="flex-1 flex items-center justify-center px-4 py-14">
 <div className="card p-8 w-full max-w-md text-center"><h1 className="text-2xl font-extrabold">Verify your email</h1>
 <p className="muted text-sm mt-3">Email verification is required before accessing the dashboard. Click the link we sent{email?<> to <b>{email}</b></>:""}.</p>
 <input className="input mt-5" type="email" placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)}/>
 {msg&&<p className="text-sm mt-3 text-cyan2" role="status">{msg}</p>}
 <button disabled={busy||!email} onClick={resend} className="btn w-full rounded-xl py-3.5 mt-5 disabled:opacity-60">{busy?"Sending…":"Resend verification email"}</button>
 <p className="text-sm muted mt-4"><Link className="text-cyan2" href="/login">Back to login</Link></p>
 </div></main><Footer/></div>}
