import{NextResponse}from"next/server";
import{runScan}from"@/lib/server-scan";
export const runtime="nodejs";export const maxDuration=60;
import{guard,enter,leave}from"@/lib/guard";
export async function POST(req:Request){
 const blocked=guard(req);if(blocked)return NextResponse.json({error:blocked},{status:429});
 enter();
 try{const{domain}=await req.json();
  if(typeof domain!=="string"||domain.length>300)return NextResponse.json({error:"Enter a valid domain."},{status:400});
  return NextResponse.json(await runScan(domain));
 }catch(e:any){return NextResponse.json({error:e?.message||"Scan failed."},{status:502})}
 finally{leave()}
}
