"use client";
import{useEffect,useState}from"react";
import Link from"next/link";
import{ShieldCheck,Sun,Moon,LayoutDashboard,History,Globe,Settings,ScanSearch,Menu,X,ShieldAlert,LogOut}from"lucide-react";
import{currentProfile}from"@/lib/cloud";
import{supabaseBrowser}from"@/lib/supabase/client";
import{supabaseConfigured}from"@/lib/supabase/config";
import{kvGet,kvSet}from"@/lib/store";
export function useTheme(){
 const[theme,setTheme]=useState("dark");
 useEffect(()=>{kvGet("theme","dark").then(t=>{setTheme(t);document.documentElement.dataset.theme=t})},[]);
 const toggle=()=>{const t=theme==="dark"?"light":"dark";setTheme(t);document.documentElement.dataset.theme=t;kvSet("theme",t)};
 return{theme,toggle};
}
export function Nav(){
 const{theme,toggle}=useTheme();const[user,setUser]=useState<any>(null);const[open,setOpen]=useState(false);
 useEffect(()=>{(async()=>{if(supabaseConfigured){const cp=await currentProfile();if(cp)setUser({name:cp.profile?.display_name||cp.user.email,email:cp.user.email,role:cp.profile?.role,verified:!!cp.user.email_confirmed_at});else setUser(null)}else setUser(await kvGet("session",null))})()},[]);
 const links=[["Home","/"],["Features","/#features"],["How it works","/#how"],["Pricing","/pricing"],["Documentation","/docs"]];
 return<header className="no-print sticky top-0 z-40 backdrop-blur border-b line" style={{background:"color-mix(in srgb,var(--bg) 85%,transparent)"}}>
  <div className="max-w-7xl mx-auto px-4 h-16 flex items-center gap-3">
   <Link href="/" className="flex items-center gap-2"><span className="w-10 h-10 rounded-xl btn flex items-center justify-center"><ShieldCheck className="w-6 h-6"/></span>
   <b className="text-lg">SiteCheck<span className="text-cyan2"> Pro</span></b></Link>
   <nav className="ml-auto hidden lg:flex gap-6 text-sm muted">{links.map(([t,h])=><Link key={t} href={h} className="hover:text-cyan2">{t}</Link>)}</nav>
   <button onClick={toggle} aria-label="Toggle theme" className="ml-auto lg:ml-4 card p-2.5 rounded-xl">{theme==="dark"?<Sun className="w-5 h-5"/>:<Moon className="w-5 h-5"/>}</button>
   {user?<><Link href="/dashboard" className="btn rounded-xl px-4 py-2 text-sm hidden sm:block">Dashboard</Link>
    <button aria-label="Logout" title="Logout" className="card p-2.5 rounded-xl" onClick={async()=>{await supabaseBrowser()?.auth.signOut();await kvSet("session",null);location.href="/"}}><LogOut className="w-5 h-5"/></button></>
    :<><Link href="/login" className="text-sm hidden sm:block">Login</Link><Link href="/register" className="btn rounded-xl px-4 py-2 text-sm">Get Started</Link></>}
   <button className="lg:hidden card p-2.5 rounded-xl" onClick={()=>setOpen(!open)} aria-label="Menu">{open?<X className="w-5 h-5"/>:<Menu className="w-5 h-5"/>}</button>
  </div>
  {open&&<nav className="lg:hidden px-4 pb-4 flex flex-col gap-3 text-sm">{links.map(([t,h])=><Link key={t} href={h} onClick={()=>setOpen(false)}>{t}</Link>)}
   <Link href="/dashboard" onClick={()=>setOpen(false)}>Dashboard</Link></nav>}
 </header>;
}
export function AppShell({children,title}:{children:React.ReactNode;title:string}){
 const[isAdmin,setIsAdmin]=useState(false);
 useEffect(()=>{if(supabaseConfigured)currentProfile().then(cp=>setIsAdmin(cp?.profile?.role==="admin"&&cp?.profile?.status==="active"))},[]);
 const items=[[LayoutDashboard,"Dashboard","/dashboard"],[ScanSearch,"Scanner","/scanner"],[History,"History","/history"],[Globe,"Domains","/domains"],[Settings,"Settings","/settings"],...(isAdmin?[[ShieldAlert,"Admin","/admin"]]as const:[])]as const;
 return<div className="min-h-screen"><Nav/>
  <div className="max-w-7xl mx-auto px-4 py-8 flex gap-6">
   <aside className="no-print hidden md:flex flex-col gap-1 w-52 shrink-0">
    {items.map(([Icon,t,h])=><Link key={t} href={h} className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-cyan2/10"><Icon className="w-5 h-5 text-cyan2"/>{t}</Link>)}
   </aside>
   <main className="flex-1 min-w-0"><h1 className="text-3xl font-extrabold mb-6">{title}</h1>{children}</main>
  </div>
  <nav className="no-print md:hidden fixed bottom-0 inset-x-0 border-t line flex justify-around py-2 z-40" style={{background:"var(--panel)"}}>
   {items.map(([Icon,t,h])=><Link key={t} href={h} className="flex flex-col items-center text-[11px] muted"><Icon className="w-5 h-5 text-cyan2"/>{t}</Link>)}
  </nav><div className="h-16 md:hidden"/></div>;
}
export function Footer(){
 return<footer className="border-t line py-8 text-center text-sm muted px-4">
  <p><b>SiteCheck Pro</b> — passive, defensive website checks only.</p>
  <p className="max-w-2xl mx-auto mt-2">Disclaimer: this scanner checks common configuration issues and can never guarantee that a website is secure or compliant. Results are guidance, not a professional security audit.</p>
 </footer>;
}
export const sevStyle:any={
 critical:{c:"#F87171",bg:"rgba(248,113,113,.12)",label:"Critical"},
 warning:{c:"#FBBF24",bg:"rgba(251,191,36,.12)",label:"Warning"},
 pass:{c:"#34D399",bg:"rgba(52,211,153,.12)",label:"Pass"},
 notice:{c:"#38BDF8",bg:"rgba(56,189,248,.12)",label:"Notice"}};
export const scoreColor=(s:number)=>s>=80?"#34D399":s>=60?"#FBBF24":"#F87171";
