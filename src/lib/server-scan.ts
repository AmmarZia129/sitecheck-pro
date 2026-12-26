import tls from "node:tls";
import dns from "node:dns/promises";
import{Finding,ScanResult,DnsRecords,normalizeDomain,isPrivateHost,scoreFindings,counts,parseCookies,headerFindings,Category}from"./scan";

export type Module="tls"|"headers"|"dns"|"cookies"|"seo"|"links"|"accessibility";
export const MODULES:Module[]=["tls","headers","dns","cookies","seo","links","accessibility"];
async function assertPublic(host:string){
 if(isPrivateHost(host))throw new Error("Private or local addresses cannot be scanned.");
 try{const a=await dns.lookup(host,{all:true});
  if(a.some(x=>isPrivateHost(x.address)))throw new Error("Domain resolves to a private address; scan blocked.");
 }catch(e:any){if(e.message?.includes("private"))throw e;}
}
const F=(category:Category,severity:Finding["severity"],title:string,detail:string,evidence:string,why:string,fix:string,reference="https://owasp.org/www-project-secure-headers/"):Finding=>
 ({id:title.toLowerCase().replace(/[^a-z0-9]+/g,"-"),category,severity,title,detail,evidence,why,fix,reference});
async function fetchSite(url:string){
 let current=url,redirects=0,res:Response;
 for(let i=0;i<6;i++){
  res=await fetch(current,{redirect:"manual",signal:AbortSignal.timeout(12000),headers:{"user-agent":"SiteCheckPro/1.0 (passive website checker)"}});
  if([301,302,303,307,308].includes(res.status)&&res.headers.get("location")){
   redirects++;const next=new URL(res.headers.get("location")!,current);
   if(!["http:","https:"].includes(next.protocol)||isPrivateHost(next.hostname))throw new Error("Redirect to a blocked address.");
   await assertPublic(next.hostname);current=next.toString();continue;}
  break;}
 const buf=await res!.arrayBuffer();
 if(buf.byteLength>3_000_000)throw new Error("Homepage exceeds the 3 MB scan size limit.");
 return{res:res!,finalUrl:current,redirects,html:new TextDecoder().decode(buf).slice(0,2_000_000),bytes:buf.byteLength};
}
function sslInfo(host:string):Promise<ScanResult["ssl"]>{
 return new Promise(resolve=>{
  const sock=tls.connect({host,port:443,servername:host,timeout:6000},()=>{
   const cert=sock.getPeerCertificate();const exp=cert?.valid_to?new Date(cert.valid_to):undefined;
   resolve({valid:sock.authorized,protocol:sock.getProtocol()||undefined,issuer:(cert?.issuer as any)?.O||(cert?.issuer as any)?.CN,
    expiresAt:exp?.toISOString(),daysLeft:exp?Math.floor((exp.getTime()-Date.now())/86400000):undefined,
    error:sock.authorized?undefined:String((sock as any).authorizationError||"Certificate not authorized")});sock.end();});
  sock.on("error",(e:any)=>resolve({valid:false,error:e.message.split("\n")[0]}));
  sock.on("timeout",()=>{sock.destroy();resolve({valid:false,error:"TLS connection timed out"})});
 });
}
async function dnsRecords(host:string):Promise<DnsRecords>{
 const safe=async<T>(p:Promise<T>,d:T)=>{try{return await p}catch{return d}};
 const root=host.replace(/^www\./,"");
 const[A,AAAA,MX,NS,TXT,CAA]=await Promise.all([
  safe(dns.resolve4(host),[] as string[]),safe(dns.resolve6(host),[] as string[]),
  safe(dns.resolveMx(root),[] as any[]),safe(dns.resolveNs(root),[] as string[]),
  safe(dns.resolveTxt(root),[] as string[][]),safe(dns.resolveCaa(root),[] as any[])]);
 return{A,AAAA,MX:MX.map((m:any)=>`${m.priority} ${m.exchange}`),NS,TXT:TXT.map(t=>t.join("")),CAA:CAA.map((c:any)=>JSON.stringify(c))};
}
const attr=(h:string,re:RegExp)=>h.match(re)?.[1]?.trim()||null;

export async function scanModule(input:string,mod:Module){
 const url=normalizeDomain(input);if(!url)throw new Error("Enter a valid public domain, e.g. example.com");
 const host=new URL(url).hostname;await assertPublic(host);
 const findings:Finding[]=[];const data:any={url,domain:host};
 if(mod==="tls"){
  const[ssl,httpCheck]=await Promise.all([sslInfo(host),(async()=>{
   try{const r=await fetch("http://"+host,{redirect:"manual",signal:AbortSignal.timeout(8000)});
    const loc=r.headers.get("location")||"";return[301,302,307,308].includes(r.status)&&loc.startsWith("https://");
   }catch{return null}})()]);
  data.ssl=ssl;data.httpsRedirect=httpCheck;
  if(ssl.valid){findings.push(F("TLS","pass","Valid SSL certificate",`${ssl.issuer||"Issuer unknown"} · ${ssl.protocol||""}`,`Expires ${ssl.expiresAt} (${ssl.daysLeft} days)`,"TLS encrypts traffic and proves server identity.","Enable auto-renewal.","https://letsencrypt.org/"));
   if((ssl.daysLeft??999)<30)findings.push(F("TLS","warning","Certificate expires soon",`${ssl.daysLeft} days left.`,"valid_to "+ssl.expiresAt,"Expired certificates break trust and block visitors.","Renew now."));
   if(ssl.protocol&&["TLSv1","TLSv1.1"].includes(ssl.protocol))findings.push(F("TLS","critical","Outdated TLS protocol",ssl.protocol,ssl.protocol,"Old TLS versions have known weaknesses.","Require TLS 1.2+ on your server."));}
  else findings.push(F("TLS","warning","Certificate could not be verified directly","Direct TLS check failed from the scanner network.",ssl.error||"unknown","Unverified certificates may indicate chain/config problems.","Verify the certificate chain with your host."));
  if(httpCheck===true)findings.push(F("TLS","pass","HTTP redirects to HTTPS","Plain HTTP is upgraded automatically.","http:// → https://","Prevents accidental insecure visits.","No action needed."));
  else if(httpCheck===false)findings.push(F("TLS","warning","HTTP does not redirect to HTTPS","Visitors on http:// are not upgraded.","No HTTPS redirect observed","Insecure entry point weakens transport security.","Add a permanent HTTP→HTTPS redirect."));
  return{module:mod,findings,data};
 }
 if(mod==="dns"){
  const rec=await dnsRecords(host);data.dns=rec;
  rec.A.length||rec.AAAA.length?findings.push(F("DNS","pass","Address records resolve",[...rec.A,...rec.AAAA].join(", "),`A: ${rec.A.join(", ")||"—"} AAAA: ${rec.AAAA.join(", ")||"—"}`,"Without address records the site is unreachable.","No action needed."))
   :findings.push(F("DNS","critical","No A/AAAA records","Domain does not resolve to an address.","(none)","Site cannot be reached by browsers.","Add A or AAAA records."));
  rec.MX.length?findings.push(F("DNS","pass","MX records present",rec.MX.join("; "),rec.MX.join("; "),"MX enables email delivery for the domain.","No action needed."))
   :findings.push(F("DNS","notice","No MX records","No mail exchangers found (fine if you don't use domain email).","(none)","Missing MX breaks domain email.","Add MX records if you use email on this domain."));
  const spf=rec.TXT.find(t=>t.startsWith("v=spf1")),dmarc=rec.TXT.find(t=>t.startsWith("v=DMARC1"));
  spf?findings.push(F("DNS","pass","SPF record present",spf,spf,"SPF reduces email spoofing.","Keep sender list current."))
     :findings.push(F("DNS","warning","No SPF record","No v=spf1 TXT record.","(none)","Attackers can spoof mail from your domain more easily.","Publish an SPF TXT record."));
  dmarc?findings.push(F("DNS","pass","DMARC record present",dmarc,dmarc,"DMARC tells receivers how to handle spoofed mail.","Move toward p=quarantine/reject."))
       :findings.push(F("DNS","warning","No DMARC record","No _dmarc TXT record found in root TXT set.","(none)","Spoofed mail has no handling policy.","Publish a DMARC record at _dmarc."));
  rec.CAA.length?findings.push(F("DNS","pass","CAA records present",rec.CAA.join("; "),rec.CAA.join("; "),"CAA restricts which CAs may issue certificates.","No action needed."))
   :findings.push(F("DNS","notice","No CAA records","Any CA may issue certificates for this domain.","(none)","CAA reduces mis-issuance risk.","Add CAA records naming your CA."));
  return{module:mod,findings,data};
 }
 const t0=Date.now();const site=await fetchSite(url);
 data.finalUrl=site.finalUrl;data.status=site.res.status;data.redirects=site.redirects;data.pageBytes=site.bytes;data.responseMs=Date.now()-t0;
 const html=site.html,H=(n:string)=>site.res.headers.get(n);
 if(mod==="headers"){
  const headers:Record<string,string|null>={};
  ["strict-transport-security","content-security-policy","x-frame-options","x-content-type-options","referrer-policy","permissions-policy"].forEach(h=>headers[h]=H(h));
  data.headers=headers;findings.push(...headerFindings(headers));
  site.finalUrl.startsWith("https://")?findings.push(F("Headers","pass","HTTPS enabled","Homepage loads over HTTPS.",site.finalUrl,"Encryption in transit is baseline security.","Keep certificate renewed."))
   :findings.push(F("Headers","critical","Not using HTTPS","Final URL is plain HTTP.",site.finalUrl,"Traffic can be read/modified in transit.","Install SSL and redirect to HTTPS."));
  if(H("server"))findings.push(F("Headers","notice","Server header exposed",H("server")!,H("server")!,"Version disclosure helps attackers fingerprint software.","Hide version details if possible."));
 }
 if(mod==="cookies"){
  const raw=(site.res.headers as any).getSetCookie? (site.res.headers as any).getSetCookie():[H("set-cookie")].filter(Boolean);
  const cookies=parseCookies(raw);data.cookies=cookies;
  if(!cookies.length)findings.push(F("Cookies","pass","No cookies set on homepage","Response sets no cookies. Note: cookies set later by scripts/login are not visible to this passive check.","(no Set-Cookie header)","Fewer cookies means smaller session-hijack surface.","No action needed."));
  cookies.forEach(c=>{
   const issues=[!c.secure&&"missing Secure",!c.httpOnly&&"missing HttpOnly",!c.sameSite&&"missing SameSite"].filter(Boolean) as string[];
   issues.length?findings.push(F("Cookies",issues.includes("missing Secure")?"warning":"notice",`Cookie "${c.name}" flags`,issues.join(", "),`Secure=${c.secure} HttpOnly=${c.httpOnly} SameSite=${c.sameSite||"—"}`,"Cookie flags limit theft via XSS, network sniffing and CSRF.","Set Secure, HttpOnly (for session cookies) and SameSite=Lax/Strict."))
    :findings.push(F("Cookies","pass",`Cookie "${c.name}" well flagged`,"Secure, HttpOnly and SameSite all set.",`SameSite=${c.sameSite}`,"Flags limit cookie theft and CSRF.","No action needed."));});
 }
 if(mod==="seo"){
  const origin=new URL(site.finalUrl).origin;
  const[robotsR,sitemapR]=await Promise.allSettled([fetch(origin+"/robots.txt",{signal:AbortSignal.timeout(6000)}),fetch(origin+"/sitemap.xml",{signal:AbortSignal.timeout(6000)})]);
  const seo={title:attr(html,/<title[^>]*>([^<]*)<\/title>/i),
   description:attr(html,/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i)||attr(html,/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i),
   h1Count:(html.match(/<h1[\s>]/gi)||[]).length,
   canonical:attr(html,/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']*)["']/i),
   ogTitle:attr(html,/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']*)["']/i),
   robots:robotsR.status==="fulfilled"&&robotsR.value.ok,sitemap:sitemapR.status==="fulfilled"&&sitemapR.value.ok,
   viewport:/<meta[^>]+name=["']viewport["']/i.test(html)};
  data.seo=seo;const ref="https://developers.google.com/search/docs/fundamentals/seo-starter-guide";
  seo.title?findings.push(F("SEO",seo.title.length>=10&&seo.title.length<=65?"pass":"warning","Page title",`"${seo.title}" (${seo.title.length} chars)`,seo.title,"Titles drive search click-through.","Aim for 10–65 characters.",ref))
   :findings.push(F("SEO","critical","Missing page title","No <title> tag.","(absent)","Search engines have nothing to show.","Add a descriptive title.",ref));
  seo.description?findings.push(F("SEO","pass","Meta description present",seo.description.slice(0,140),seo.description,"Controls your search snippet.","Keep under ~160 chars.",ref))
   :findings.push(F("SEO","warning","Missing meta description","Snippet will be auto-generated.","(absent)","Weak snippet lowers clicks.","Add a meta description.",ref));
  seo.h1Count===1?findings.push(F("SEO","pass","Single H1 heading","Exactly one H1.","1 × <h1>","Clear document outline.","No action needed.",ref))
   :findings.push(F("SEO","warning",seo.h1Count===0?"No H1 heading":"Multiple H1 headings",`${seo.h1Count} H1 tags.`,`${seo.h1Count} × <h1>`,"Confuses outline/accessibility.","Use exactly one H1.",ref));
  seo.canonical?findings.push(F("SEO","pass","Canonical URL set",seo.canonical,seo.canonical,"Prevents duplicate-content dilution.","No action needed.",ref))
   :findings.push(F("SEO","notice","No canonical URL","Duplicate-content risk.","(absent)","Duplicates split ranking signals.","Add rel=canonical.",ref));
  seo.ogTitle?findings.push(F("SEO","pass","Open Graph present",seo.ogTitle,seo.ogTitle,"Rich social shares.","No action needed.",ref))
   :findings.push(F("SEO","notice","No Open Graph title","Shares may look plain.","(absent)","Plain shares get fewer clicks.","Add og:title/og:image.",ref));
  seo.robots?findings.push(F("SEO","pass","robots.txt found",origin+"/robots.txt","200 OK","Guides crawlers.","No action needed.",ref))
   :findings.push(F("SEO","warning","No robots.txt","Crawlers get no guidance.","Not found","Uncontrolled crawling.","Add robots.txt.",ref));
  seo.sitemap?findings.push(F("SEO","pass","sitemap.xml found",origin+"/sitemap.xml","200 OK","Helps discovery.","Submit in Search Console.",ref))
   :findings.push(F("SEO","warning","No sitemap.xml","Pages discovered slowly.","Not found","Slow indexing.","Publish a sitemap.",ref));
  seo.viewport?findings.push(F("SEO","pass","Mobile viewport set","Responsive viewport meta present.","viewport meta","Mobile-first indexing.","Test 360–430px.",ref))
   :findings.push(F("SEO","warning","No viewport meta","Renders zoomed-out on phones.","(absent)","Mobile-first indexing penalises this.","Add viewport meta.",ref));
 }
 if(mod==="links"){
  const origin=new URL(site.finalUrl).origin;
  const hrefs=[...html.matchAll(/href=["']([^"'#]+)["']/gi)].map(m=>m[1]);
  const internal=[...new Set(hrefs.map(h=>{try{const x=new URL(h,site.finalUrl);return x.origin===origin?x.toString():null}catch{return null}}).filter(Boolean)as string[])].slice(0,20);
  const broken:{url:string;status:number}[]=[];
  await Promise.all(internal.map(async link=>{try{
   let r=await fetch(link,{method:"HEAD",redirect:"follow",signal:AbortSignal.timeout(6000)});
   if(r.status===405)r=await fetch(link,{signal:AbortSignal.timeout(6000)});
   if(r.status>=400)broken.push({url:link,status:r.status});}catch{broken.push({url:link,status:0})}}));
  data.links={checked:internal.length,broken,total:hrefs.length};
  broken.length?findings.push(F("SEO","warning","Broken internal links",broken.map(b=>`${b.url} (${b.status||"unreachable"})`).join("; ").slice(0,300),`${broken.length} of ${internal.length} checked`,"Broken links hurt users and crawling.","Fix or remove these links."))
   :findings.push(F("SEO","pass","No broken links in sample",`${internal.length} internal links checked.`,"All sampled links OK","Healthy internal linking.","Re-check after changes."));
 }
 if(mod==="accessibility"){
  const imgs=html.match(/<img[^>]*>/gi)||[];
  const missingAlt=imgs.filter(t=>!/alt\s*=\s*["'][^"']+["']/i.test(t)).length;
  data.images={total:imgs.length,missingAlt};const ref="https://www.w3.org/WAI/WCAG22/quickref/";
  missingAlt===0?findings.push(F("Accessibility","pass","Images have alt text",`${imgs.length} images checked.`,"0 missing","Screen readers need text alternatives.","Keep describing meaningful images.",ref))
   :findings.push(F("Accessibility","warning","Images missing alt text",`${missingAlt} of ${imgs.length} images.`,"img tags without alt","Invisible content for screen-reader users.","Add alt text (alt=\"\" for decoration).",ref));
  /<html[^>]+lang=/i.test(html)?findings.push(F("Accessibility","pass","Language declared","html lang present.","lang attribute","Correct pronunciation by screen readers.","No action needed.",ref))
   :findings.push(F("Accessibility","warning","No html lang attribute","Pronunciation may be wrong.","(absent)","WCAG language-of-page failure.","Add lang attribute.",ref));
  const inputs=(html.match(/<input[^>]*>/gi)||[]).filter(t=>!/type=["'](hidden|submit|button)["']/i.test(t));
  const unlabelled=inputs.filter(t=>!/aria-label|id=/i.test(t)).length;
  unlabelled?findings.push(F("Accessibility","notice","Inputs may lack labels",`${unlabelled} inputs without id/aria-label.`,"input tags","Unlabelled fields are unusable with assistive tech.","Pair inputs with <label>.",ref))
   :findings.push(F("Accessibility","pass","Form inputs labelled",`${inputs.length} inputs checked.`,"All labelled","Usable forms for everyone.","No action needed.",ref));
  const headings=[...html.matchAll(/<h([1-6])[\s>]/gi)].map(m=>+m[1]);
  let skip=false;for(let i=1;i<headings.length;i++)if(headings[i]>headings[i-1]+1)skip=true;
  skip?findings.push(F("Accessibility","notice","Heading levels skip","Heading order jumps levels.",headings.join("→"),"Skipped levels confuse navigation.","Use sequential heading levels.",ref))
   :findings.push(F("Accessibility","pass","Heading order sequential",`${headings.length} headings checked.`,headings.join("→")||"none","Logical document outline.","No action needed.",ref));
 }
 return{module:mod,findings,data};
}
export async function runScan(input:string):Promise<ScanResult>{
 const parts=[];for(const m of MODULES)parts.push(await scanModule(input,m));
 return assemble(parts);
}
export function assemble(parts:{findings:Finding[];data:any}[]):ScanResult{
 const findings=parts.flatMap(p=>p.findings);
 const d=Object.assign({},...parts.map(p=>p.data));
 const{score,grade,categories}=scoreFindings(findings);
 return{id:Math.random().toString(36).slice(2,10),url:d.url,finalUrl:d.finalUrl||d.url,domain:d.domain,scannedAt:new Date().toISOString(),
  status:d.status||0,responseMs:d.responseMs||0,pageBytes:d.pageBytes||0,redirects:d.redirects||0,httpsRedirect:d.httpsRedirect??null,
  score,grade,categories,findings,ssl:d.ssl||{valid:false},headers:d.headers||{},dns:d.dns||{A:[],AAAA:[],MX:[],NS:[],TXT:[],CAA:[]},
  cookies:d.cookies||[],seo:d.seo||{title:null,description:null,h1Count:0,canonical:null,ogTitle:null,robots:false,sitemap:false,viewport:false},
  links:d.links||{checked:0,broken:[],total:0},images:d.images||{total:0,missingAlt:0},counts:counts(findings)};
}
