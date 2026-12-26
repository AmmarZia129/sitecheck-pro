"use client";
import{useState}from"react";
import{useRouter}from"next/navigation";
import Link from"next/link";
import{ShieldCheck,Lock,Search,Gauge,Accessibility,Link2,Globe,Network,Cookie,CheckCircle2,ArrowRight}from"lucide-react";
import{Nav,Footer,scoreColor}from"@/components/Shell";
const cats=[["TLS / SSL",Lock,"Certificate validity, protocol, expiry, HTTPS redirect"],["Security Headers",ShieldCheck,"CSP, HSTS, X-Frame-Options and more"],["DNS",Network,"A/AAAA/MX/NS/TXT/CAA, SPF & DMARC"],["Cookies",Cookie,"Secure, HttpOnly and SameSite flags"],["SEO",Search,"Title, meta, canonical, robots, sitemap"],["Accessibility",Accessibility,"Alt text, labels, language, heading order"],["Links",Link2,"Broken internal link sampling"],["Performance",Gauge,"Response time and page weight"]]as const;
export default function Home(){
 const[domain,setDomain]=useState("");const router=useRouter();
 const go=(d:string)=>router.push("/scanner?domain="+encodeURIComponent(d));
 return<div className="min-h-screen"><Nav/><main className="max-w-7xl mx-auto px-4 pb-20">
  <section className="text-center pt-16 pb-12">
   <p className="text-cyan2 font-semibold tracking-widest text-xs">PASSIVE WEBSITE HEALTH & SECURITY CHECKER</p>
   <h1 className="text-4xl sm:text-6xl font-extrabold mt-3 leading-tight">Know What's Happening<br/>Behind Your <span className="text-transparent bg-clip-text bg-gradient-to-r from-electric to-cyan2">Website.</span></h1>
   <p className="muted max-w-2xl mx-auto mt-4">Real scans of SSL, security headers, DNS, cookies, SEO, links and accessibility — one score, clear evidence, and exact fixes before you launch.</p>
   <form className="mt-8 flex flex-col sm:flex-row gap-3 max-w-2xl mx-auto" onSubmit={e=>{e.preventDefault();if(domain.trim())go(domain)}}>
    <div className="flex-1 flex items-center gap-2 card px-4"><Globe className="w-5 h-5 muted"/>
     <input value={domain} onChange={e=>setDomain(e.target.value)} placeholder="Enter your domain — e.g. yoursite.com" className="bg-transparent outline-none py-4 w-full" aria-label="Domain to scan"/></div>
    <button className="btn rounded-2xl px-8 py-4 inline-flex items-center justify-center gap-2">Scan Website <ArrowRight className="w-5 h-5"/></button>
   </form>
   <button onClick={()=>go("example.com")} className="mt-3 text-sm text-cyan2 underline">Try a sample scan (example.com)</button>
  </section>

  <section className="card p-6 max-w-4xl mx-auto" aria-label="Example report preview">
   <p className="text-xs muted tracking-widest">EXAMPLE REPORT PREVIEW</p>
   <div className="flex flex-col sm:flex-row items-center gap-8 mt-4">
    <div className="relative w-[170px] h-[170px] shrink-0">
     <svg viewBox="0 0 200 200" className="w-full h-full -rotate-90"><circle cx="100" cy="100" r="84" fill="none" stroke="var(--line)" strokeWidth="14"/>
     <circle cx="100" cy="100" r="84" fill="none" stroke={scoreColor(82)} strokeWidth="14" strokeLinecap="round" strokeDasharray={528} strokeDashoffset={528*0.18}/></svg>
     <div className="absolute inset-0 flex flex-col items-center justify-center"><span className="text-5xl font-extrabold">82</span><span className="muted text-sm">/100 · Grade B</span></div></div>
    <div className="flex-1 w-full space-y-3">{[["Headers",74],["TLS",95],["DNS",88],["SEO",70]].map(([k,v]:any)=>
     <div key={k}><div className="flex justify-between text-sm"><span>{k}</span><b style={{color:scoreColor(v)}}>{v}</b></div>
     <div className="h-2 rounded-full mt-1" style={{background:"var(--line)"}}><div className="h-full rounded-full" style={{width:v+"%",background:scoreColor(v)}}/></div></div>)}
     <p className="text-sm muted">Illustrative preview — run a scan for your real score.</p></div>
   </div></section>

  <section id="features" className="pt-20"><h2 className="text-3xl font-extrabold text-center">Everything checked in one scan</h2>
   <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-8">{cats.map(([t,Icon,d])=>
    <div key={t} className="card p-5"><Icon className="w-7 h-7 text-cyan2"/><h3 className="font-bold mt-3">{t}</h3><p className="text-sm muted mt-1">{d}</p></div>)}</div></section>

  <section id="how" className="pt-20"><h2 className="text-3xl font-extrabold text-center">How it works</h2>
   <div className="grid md:grid-cols-3 gap-4 mt-8 max-w-5xl mx-auto">
    {[["1. Enter a domain","Any public website — private and local addresses are blocked for safety."],
      ["2. Modules scan live","TLS, headers, DNS, cookies, SEO, links and accessibility run one by one with real progress."],
      ["3. Fix with evidence","Every finding shows severity, evidence, why it matters and the exact fix. Export PDF, JSON or CSV."]].map(([t,d])=>
     <div key={t} className="card p-6"><h3 className="font-bold text-lg">{t}</h3><p className="muted text-sm mt-2">{d}</p></div>)}
   </div>
   <p className="text-center muted text-sm mt-6 max-w-2xl mx-auto">Scoring is deterministic: TLS 25 · Headers 30 · DNS 15 · Cookies 10 · SEO 10 · Accessibility 10. Critical −30, warning −12, notice −3 within each category.</p>
  </section>

  <section className="pt-20 text-center"><h2 className="text-3xl font-extrabold">Simple pricing</h2>
   <p className="muted mt-2">Free forever for basics. Developer $19 · Agency $49 one-time.</p>
   <Link href="/pricing" className="btn rounded-xl px-6 py-3 inline-block mt-5">See pricing</Link></section>

  <section className="pt-20 max-w-3xl mx-auto"><h2 className="text-3xl font-extrabold text-center">Questions</h2>
   <div className="mt-8 space-y-3">
    {[["Is the scan real?","Yes — live fetches, certificate inspection, DNS lookups and link checks. Nothing simulated."],
      ["Does a good score guarantee security?","No. We check common configuration issues passively; we can never guarantee a site is secure or compliant."],
      ["Do you attack or log into sites?","Never. Checks are passive and defensive only — the same requests a browser makes."]].map(([q,a])=>
     <details key={q} className="card p-5"><summary className="font-semibold cursor-pointer">{q}</summary><p className="text-sm muted mt-3">{a}</p></details>)}
   </div></section>
 </main><Footer/></div>;
}
