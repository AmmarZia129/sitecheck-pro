import{createServerClient}from"@supabase/ssr";
import{NextResponse,type NextRequest}from"next/server";
const PROTECTED=["/dashboard","/history","/domains","/settings","/admin"];
export async function middleware(req:NextRequest){
 const res=NextResponse.next({request:req});
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 if(!url||!key)return res; // local demo mode
 const supabase=createServerClient(url,key,{cookies:{
  getAll:()=>req.cookies.getAll(),
  setAll:(list)=>list.forEach(({name,value,options})=>res.cookies.set(name,value,options))}});
 const{data:{user}}=await supabase.auth.getUser();
 const path=req.nextUrl.pathname;
 if(PROTECTED.some(p=>path===p||path.startsWith(p+"/"))){
  if(!user){const u=req.nextUrl.clone();u.pathname="/login";u.searchParams.set("next",path);return NextResponse.redirect(u)}
  if(!user.email_confirmed_at){const u=req.nextUrl.clone();u.pathname="/verify-email";return NextResponse.redirect(u)}
 }
 return res;
}
export const config={matcher:["/((?!_next/static|_next/image|favicon.ico|api/scan).*)"]};
