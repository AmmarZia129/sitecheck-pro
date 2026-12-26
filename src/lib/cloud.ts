"use client";
import{supabaseBrowser}from"./supabase/client";
import type{ScanResult}from"./scan";
export async function currentUser(){
 const sb=supabaseBrowser();if(!sb)return null;
 const{data:{user}}=await sb.auth.getUser();return user;
}
export async function currentProfile(){
 const sb=supabaseBrowser();const user=await currentUser();if(!sb||!user)return null;
 const{data}=await sb.from("sitecheck_profiles").select("*").eq("id",user.id).maybeSingle();
 return{user,profile:data};
}
export async function saveScanCloud(r:ScanResult):Promise<string|null>{
 const sb=supabaseBrowser();const user=await currentUser();
 if(!sb||!user||!user.email_confirmed_at)return null;
 const{data,error}=await sb.from("sitecheck_check_runs").insert({
  user_id:user.id,domain:r.domain,url:r.finalUrl,score:r.score,grade:r.grade,counts:r.counts,result:r})
  .select("id").single();
 if(error||!data)return null;
 const modules=[...new Set(r.findings.map(f=>f.category))];
 await sb.from("sitecheck_check_results").insert(modules.map(m=>({
  run_id:data.id,user_id:user.id,module:m.toLowerCase(),
  findings:r.findings.filter(f=>f.category===m),category_scores:r.categories})));
 return data.id;
}
export interface CloudRun{id:string;domain:string;score:number;grade:string;counts:any;created_at:string;result:ScanResult|null}
export async function listCloudRuns(opts:{q?:string;sort?:string;page?:number;pageSize?:number}={}){
 const sb=supabaseBrowser();if(!sb)return{runs:[] as CloudRun[],total:0};
 const page=opts.page||0,size=opts.pageSize||10;
 let query=sb.from("sitecheck_check_runs").select("id,domain,score,grade,counts,created_at,result",{count:"exact"});
 if(opts.q)query=query.ilike("domain",`%${opts.q}%`);
 const sort=opts.sort||"newest";
 if(sort==="oldest")query=query.order("created_at",{ascending:true});
 else if(sort==="score-desc")query=query.order("score",{ascending:false});
 else if(sort==="score-asc")query=query.order("score",{ascending:true});
 else query=query.order("created_at",{ascending:false});
 const{data,count}=await query.range(page*size,page*size+size-1);
 return{runs:(data||[])as CloudRun[],total:count||0};
}
export async function deleteCloudRun(id:string){
 const sb=supabaseBrowser();if(!sb)return false;
 const{error}=await sb.from("sitecheck_check_runs").delete().eq("id",id);return!error;
}
export async function getCloudReport(id:string):Promise<ScanResult|null>{
 const sb=supabaseBrowser();if(!sb)return null;
 const{data}=await sb.from("sitecheck_check_runs").select("result").eq("id",id).maybeSingle();
 return(data?.result as ScanResult)||null;
}
