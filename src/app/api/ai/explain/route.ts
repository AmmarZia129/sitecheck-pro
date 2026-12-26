import{NextResponse}from"next/server";
export const runtime="nodejs";
// Optional Gemini explanation. Never changes score/findings. Built-in fallback.
export async function POST(req:Request){
 const{finding,summary}=await req.json().catch(()=>({}));
 const fallback=finding?`${finding.title}: ${finding.why} Recommended fix: ${finding.fix}`
  :summary?`This site scored ${summary.score}/100 (grade ${summary.grade}) with ${summary.critical} critical and ${summary.warning} warning findings. Address critical items first, then warnings.`
  :"No explanation available.";
 const key=process.env.GEMINI_API_KEY;
 if(!key)return NextResponse.json({text:fallback,source:"built-in"});
 try{
  const prompt=`Explain in plain English for a website owner (max 120 words). Do not invent facts or change any score. Context: ${JSON.stringify(finding||summary)}`;
  const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_MODEL||"gemini-3.5-flash-lite"}:generateContent`,
   {method:"POST",headers:{"content-type":"application/json","x-goog-api-key":key},
    body:JSON.stringify({contents:[{parts:[{text:prompt}]}]}),signal:AbortSignal.timeout(20000)});
  const d=await r.json();const text=d?.candidates?.[0]?.content?.parts?.[0]?.text;
  return NextResponse.json(text?{text,source:"ai"}:{text:fallback,source:"built-in"});
 }catch{return NextResponse.json({text:fallback,source:"built-in"})}
}
