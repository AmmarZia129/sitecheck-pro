"use client";
import{useState}from"react";
import Link from"next/link";
import{Nav,Footer}from"./Shell";
import{kvGet,kvSet,hash,User}from"@/lib/store";
export default function AuthForm({mode}:{mode:"login"|"register"}){
 const[name,setName]=useState("");const[email,setEmail]=useState("");const[pass,setPass]=useState("");const[msg,setMsg]=useState("");
 async function submit(e:any){e.preventDefault();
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
  }}
 return<div className="min-h-screen flex flex-col"><Nav/>
  <main className="flex-1 flex items-center justify-center px-4 py-14">
   <form onSubmit={submit} className="card p-8 w-full max-w-md">
    <h1 className="text-2xl font-extrabold">{mode==="login"?"Welcome back":"Create your account"}</h1>
    <p className="muted text-sm mt-2">Local demo mode: accounts live only in this browser until Supabase is connected via environment variables. Nothing is sent to a server.</p>
    {mode==="register"&&<input className="input mt-5" placeholder="Name" value={name} onChange={e=>setName(e.target.value)} required/>}
    <input className="input mt-4" type="email" placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} required/>
    <input className="input mt-4" type="password" placeholder="Password (min 8 characters)" value={pass} onChange={e=>setPass(e.target.value)} required/>
    {msg&&<p className="text-amber-300 text-sm mt-3">{msg}</p>}
    <button className="btn w-full rounded-xl py-3.5 mt-6">{mode==="login"?"Login":"Create account"}</button>
    <p className="text-sm muted mt-4 text-center">{mode==="login"?<>New here? <Link className="text-cyan2" href="/register">Register</Link></>
     :<>Already registered? <Link className="text-cyan2" href="/login">Login</Link></>}</p>
   </form></main><Footer/></div>;
}
