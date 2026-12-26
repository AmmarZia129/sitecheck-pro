import{NextResponse}from"next/server";
import{scanModule,MODULES,Module}from"@/lib/server-scan";
import{guard}from"@/lib/guard";
export const runtime="nodejs";export const maxDuration=60;
export async function POST(req:Request){
 const blocked=guard(req);if(blocked)return NextResponse.json({error:blocked},{status:429});
 try{const{domain,module}=await req.json();
  if(typeof domain!=="string"||!MODULES.includes(module))return NextResponse.json({error:"Invalid scan request."},{status:400});
  return NextResponse.json(await scanModule(domain,module as Module));
 }catch(e:any){return NextResponse.json({error:e?.message||"Module scan failed."},{status:502})}
}
