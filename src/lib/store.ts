import type{ScanResult}from"./scan";
// Hand-rolled IndexedDB wrapper with localStorage fallback.
function idb():Promise<IDBDatabase|null>{
 return new Promise(res=>{try{const r=indexedDB.open("sitecheck-pro",1);
  r.onupgradeneeded=()=>{r.result.createObjectStore("reports",{keyPath:"id"});r.result.createObjectStore("kv")};
  r.onsuccess=()=>res(r.result);r.onerror=()=>res(null);}catch{res(null)}});
}
async function tx<T>(store:string,mode:IDBTransactionMode,fn:(s:IDBObjectStore)=>IDBRequest<T>):Promise<T|null>{
 const db=await idb();if(!db)return null;
 return new Promise(res=>{const req=fn(db.transaction(store,mode).objectStore(store));
  req.onsuccess=()=>res(req.result);req.onerror=()=>res(null);});
}
export async function saveReport(r:ScanResult){
 const ok=await tx("reports","readwrite",s=>s.put(r));
 if(!ok){const all=await listReports();localStorage.setItem("scp-reports",JSON.stringify([r,...all.filter(x=>x.id!==r.id)].slice(0,50)))}
}
export async function listReports():Promise<ScanResult[]>{
 const all=await tx<ScanResult[]>("reports","readonly",s=>s.getAll() as any);
 if(all&&all.length)return all.sort((a,b)=>b.scannedAt.localeCompare(a.scannedAt));
 try{return JSON.parse(localStorage.getItem("scp-reports")||"[]")}catch{return[]}
}
export async function getReport(id:string){return(await listReports()).find(r=>r.id===id)||null}
export async function deleteReport(id:string){
 await tx("reports","readwrite",s=>s.delete(id));
 const all=(await listReports()).filter(r=>r.id!==id);localStorage.setItem("scp-reports",JSON.stringify(all));
}
export async function kvGet<T>(k:string,d:T):Promise<T>{
 const v=await tx("kv","readonly",s=>s.get(k));if(v!==null&&v!==undefined)return v as T;
 try{const s=localStorage.getItem("scp-"+k);return s?JSON.parse(s):d}catch{return d}
}
export async function kvSet(k:string,v:any){await tx("kv","readwrite",s=>s.put(v,k));try{localStorage.setItem("scp-"+k,JSON.stringify(v))}catch{}}
export interface User{name:string;email:string;passHash:string;createdAt:string}
export const hash=async(s:string)=>{const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode("scp:"+s));
 return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("")};
