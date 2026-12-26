import{NextResponse}from"next/server";
export const runtime="nodejs";
// Admin access is decided server-side from ADMIN_EMAILS env — no hardcoded admin.
export async function POST(req:Request){
 const{email}=await req.json().catch(()=>({}));
 const admins=(process.env.ADMIN_EMAILS||"").split(",").map(s=>s.trim().toLowerCase()).filter(Boolean);
 return NextResponse.json({configured:admins.length>0,isAdmin:!!email&&admins.includes(String(email).toLowerCase())});
}
