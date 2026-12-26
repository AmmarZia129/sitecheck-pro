import{NextResponse}from"next/server";
import{supabaseServer,supabaseAdmin}from"@/lib/supabase/server";
export const runtime="nodejs";
// Server-restricted: verify session + profiles.role='admin' before any service-role use.
async function requireAdmin(){
 const sb=await supabaseServer();if(!sb)return{error:"Supabase not configured",status:501};
 const{data:{user}}=await sb.auth.getUser();
 if(!user)return{error:"Sign in required",status:401};
 const{data:profile}=await sb.from("sitecheck_profiles").select("role,status").eq("id",user.id).maybeSingle();
 if(profile?.role!=="admin"||profile?.status!=="active")return{error:"Admin access required",status:403};
 const admin=supabaseAdmin();
 if(!admin)return{error:"SUPABASE_SERVICE_ROLE_KEY not configured on server",status:501};
 return{user,admin};
}
export async function GET(req:Request){
 const ctx:any=await requireAdmin();
 if(ctx.error)return NextResponse.json({error:ctx.error},{status:ctx.status});
 const q=new URL(req.url).searchParams.get("q")||"";
 let usersQ=ctx.admin.from("sitecheck_profiles").select("id,email,display_name,role,status,created_at").order("created_at",{ascending:false}).limit(100);
 if(q)usersQ=usersQ.ilike("email",`%${q}%`);
 const[users,runs,activity]=await Promise.all([
  usersQ,
  ctx.admin.from("sitecheck_check_runs").select("id,user_id,domain,score,grade,created_at").order("created_at",{ascending:false}).limit(50),
  ctx.admin.from("sitecheck_admin_activity").select("*").order("created_at",{ascending:false}).limit(50)]);
 const allUsers=await ctx.admin.from("sitecheck_profiles").select("id",{count:"exact",head:true});
 const allRuns=await ctx.admin.from("sitecheck_check_runs").select("id",{count:"exact",head:true});
 // Never return passwords/tokens — profiles has none.
 return NextResponse.json({totalUsers:allUsers.count||0,totalChecks:allRuns.count||0,
  users:users.data||[],recentChecks:runs.data||[],activity:activity.data||[]});
}
export async function POST(req:Request){
 const ctx:any=await requireAdmin();
 if(ctx.error)return NextResponse.json({error:ctx.error},{status:ctx.status});
 const{action,targetId,value}=await req.json().catch(()=>({}));
 if(!["set-status","set-role"].includes(action)||!targetId)
  return NextResponse.json({error:"Invalid action"},{status:400});
 if(targetId===ctx.user.id)return NextResponse.json({error:"You cannot change your own role/status"},{status:400});
 const patch=action==="set-status"?{status:value}:{role:value};
 if(action==="set-status"&&!["active","suspended"].includes(value))return NextResponse.json({error:"Invalid status"},{status:400});
 if(action==="set-role"&&!["user","admin"].includes(value))return NextResponse.json({error:"Invalid role"},{status:400});
 const{error}=await ctx.admin.from("sitecheck_profiles").update(patch).eq("id",targetId);
 if(error)return NextResponse.json({error:error.message},{status:500});
 await ctx.admin.from("sitecheck_admin_activity").insert({admin_id:ctx.user.id,action,target:targetId,detail:patch});
 return NextResponse.json({ok:true});
}
