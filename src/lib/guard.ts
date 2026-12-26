// Rate + concurrency guard for scan endpoints (per-instance, MVP).
const hits=new Map<string,number[]>();let active=0;
export function guard(req:Request):string|null{
 const ip=req.headers.get("x-forwarded-for")?.split(",")[0]||"local";
 const now=Date.now();const arr=(hits.get(ip)||[]).filter(t=>now-t<60000);
 if(arr.length>=20)return"Rate limit: max 20 scan requests per minute.";
 if(active>=4)return"Scanner busy — too many concurrent scans, retry shortly.";
 arr.push(now);hits.set(ip,arr);return null;
}
export const enter=()=>{active++};export const leave=()=>{active=Math.max(0,active-1)};
