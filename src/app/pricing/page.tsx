"use client";
import{CheckCircle2}from"lucide-react";
import{Nav,Footer}from"@/components/Shell";
import{PLANS,Plan}from"@/lib/license";
export default function Pricing(){
 return<div className="min-h-screen"><Nav/><main className="max-w-6xl mx-auto px-4 py-16">
  <h1 className="text-4xl font-extrabold text-center">Simple one-time pricing</h1>
  <p className="muted text-center mt-3">Pay once, use forever. No subscription.</p>
  <div className="grid md:grid-cols-3 gap-4 mt-10">
   {(Object.entries(PLANS)as[Plan,typeof PLANS[Plan]][]).map(([id,p])=>
    <div key={id} className={`card p-6 ${id==="developer"?"!border-cyan2/60 relative":""}`}>
     {id==="developer"&&<span className="absolute -top-3 left-1/2 -translate-x-1/2 btn text-xs px-3 py-1 rounded-full">Most popular</span>}
     <h2 className="font-bold text-lg">{p.name}</h2>
     <p className="text-5xl font-extrabold mt-4">${p.price}<span className="text-sm muted font-normal">{p.price?" one-time":" forever"}</span></p>
     <ul className="mt-5 space-y-2 text-sm">{p.features.map(f=><li key={f} className="flex gap-2"><CheckCircle2 className="w-4 h-4 text-cyan2 mt-0.5"/>{f}</li>)}</ul>
     <a href={id==="free"?"/scanner":"/settings"} className={`block text-center w-full rounded-xl py-3 mt-6 ${id==="developer"?"btn":"card"}`}>
      {id==="free"?"Start scanning free":"Activate license key"}</a></div>)}
  </div>
  <p className="text-center text-xs muted mt-6">Checkout is not connected in this MVP — paid plans activate with a license key in Settings. The scanner itself is fully free.</p>
 </main><Footer/></div>;
}
