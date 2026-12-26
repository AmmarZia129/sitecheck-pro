"use client";
import{useState}from"react";
import Link from"next/link";
import{Nav,Footer}from"./Shell";
import{kvGet,kvSet,hash,User}from"@/lib/store";
import{supabaseBrowser}from"@/lib/supabase/client";
import{supabaseConfigured,siteUrl}from"@/lib/supabase/config";
export default function AuthForm({mode}:{mode:"login"|"register"}){
 const[name,setName]=useState("");const[email,setEmail]=useState("");const[pass,setPass]=useState("");const[msg,setMsg]=useState("");const[busy,setBusy]=useState(false);const[ok,setOk]=useState(false);
 async function submit(e:any){e.preventDefault();setBusy(true);setMsg("");setOk(false);
  try{
  const sb=supabaseBrowser();
  if(sb){
   if(mode==="register"){
    if(pass.length<8){setMsg("Password must be at least 8 characters.");return}
    const{data,error}=await sb.auth.signUp({email,password:pass,options:{data:{display_name:name||email.split("@")[0]},emailRedirectTo:siteUrl+"/auth/callback?next=/dashboard"}});
    if(error){setMsg(error.message);return}
    if(data.session&&data.user?.email_confirmed_at){location.href="/dashboard";return}
    setOk(true);setMsg("Account created. Check your email and click the verification link, then login.");return;
   }
   const{data,error}=await sb.auth.signInWithPassword({email,password:pass});
   if(error){setMsg(/confirm/i.test(error.message)?"Please verify your email first — check your inbox for the verification link.":error.message);return}
   if(!data.user?.email_confirmed_at){location.href="/verify-email";return}
   const next=new URLSearchParams(location.search).get("next");
   location.href=next&&next.startsWith("/")?next:"/dashboard";return;
  }
  const users:User[]=await kvGet("users",[]);
  if(mode==="register"){
   if(pass.length<8){setMsg("Password must be at least 8 characters.");return}
   if(users.some(u=>u.email===email.toLowerCase())){setMsg("Account already exists on this device — login instead.");return}
   const user={name:name||email.split("@")[0],email:email.toLowerCase(),passHash:await hash(pass),createdAt:new Date().toISOString()};
   await kvSet("users",[...users,user]);await kvSet("session",{name:user.name,email:user.email});location.href="/dashboard";
  }else{
   const user=users.find(u=>u.email===email.toLowerCase());
   if(!user||user.passHash!==await hash(pass)){setMsg("No matching local account. Register first, or check your password.");return}
   await kvSet("session",{name:user.name,email:user.email});location.href="/dashboard";
  }}catch(err:any){setMsg(err?.message||"Something went wrong.")}finally{setBusy(false)}}
 return<div className="min-h-screen flex flex-col"><Nav/>
  <main className="flex-1 flex items-center justify-center px-4 py-14">
   <form onSubmit={submit} className="card p-8 w-full max-w-md">
    <h1 className="text-2xl font-extrabold">{mode==="login"?"Welcome back":"Create your account"}</h1>
    {supabaseConfigured?<p className="muted text-sm mt-2">Secure account powered by Supabase. {mode==="register"?"Email verification is required before dashboard access.":""}</p>:<p className="muted text-sm mt-2">Local demo mode: accounts live only in this browser until Supabase is connected via environment variables. Nothing is sent to a server.</p>}
    {mode==="register"&&<input className="input mt-5" placeholder="Name" value={name} onChange={e=>setName(e.target.value)} required/>}
    <input className="input mt-4" type="email" placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} required/>
    <input className="input mt-4" type="password" placeholder="Password (min 8 characters)" value={pass} onChange={e=>setPass(e.target.value)} required/>
    {msg&&<p className={(ok?"text-emerald-300":"text-amber-300")+" text-sm mt-3"} role="status">{msg}</p>}
    <button disabled={busy} className="btn w-full rounded-xl py-3.5 mt-6 disabled:opacity-60">{busy?"Please wait…":mode==="login"?"Login":"Create account"}</button>
    {mode==="login"&&supabaseConfigured&&<p className="text-sm text-center mt-3"><Link className="text-cyan2" href="/forgot-password">Forgot password?</Link></p>}
    <p className="text-sm muted mt-4 text-center">{mode==="login"?<>New here? <Link className="text-cyan2" href="/register">Register</Link></>
     :<>Already registered? <Link className="text-cyan2" href="/login">Login</Link></>}</p>
   </form></main><Footer/></div>;
}
