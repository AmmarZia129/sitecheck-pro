export type Severity="critical"|"warning"|"pass"|"notice";
export type Category="TLS"|"Headers"|"DNS"|"Cookies"|"SEO"|"Accessibility";
export interface Finding{id:string;category:Category;severity:Severity;title:string;detail:string;evidence:string;why:string;fix:string;reference:string}
export interface DnsRecords{A:string[];AAAA:string[];MX:string[];NS:string[];TXT:string[];CAA:string[]}
export interface CookieInfo{name:string;secure:boolean;httpOnly:boolean;sameSite:string|null}
export interface ScanResult{
 id:string;url:string;finalUrl:string;domain:string;scannedAt:string;status:number;responseMs:number;pageBytes:number;redirects:number;httpsRedirect:boolean|null;
 score:number;grade:string;categories:Record<Category,number>;findings:Finding[];
 ssl:{valid:boolean;protocol?:string;issuer?:string;expiresAt?:string;daysLeft?:number;error?:string};
 headers:Record<string,string|null>;dns:DnsRecords;cookies:CookieInfo[];
 seo:{title:string|null;description:string|null;h1Count:number;canonical:string|null;ogTitle:string|null;robots:boolean;sitemap:boolean;viewport:boolean};
 links:{checked:number;broken:{url:string;status:number}[];total:number};
 images:{total:number;missingAlt:number};counts:Record<Severity,number>;
}
export function normalizeDomain(input:string):string|null{
 let s=input.trim().toLowerCase(); if(!s) return null;
 if(!/^https?:\/\//.test(s)) s="https://"+s;
 try{const u=new URL(s);
  if(!["http:","https:"].includes(u.protocol)) return null;
  if(u.username||u.password) return null;
  const h=u.hostname;
  if(!h.includes(".")||h.endsWith(".")||/[^a-z0-9.\-]/.test(h)) return null;
  if(isPrivateHost(h)) return null;
  return u.origin+(u.pathname==="/"?"":u.pathname);
 }catch{return null}
}
export function isPrivateHost(h:string):boolean{
 h=h.toLowerCase().replace(/^\[|\]$/g,"");
 if(h==="localhost"||h.endsWith(".local")||h.endsWith(".internal")||h.endsWith(".lan")) return true;
 if(h==="::1"||h==="::"||h.startsWith("fe8")||h.startsWith("fe9")||h.startsWith("fea")||h.startsWith("feb")||h.startsWith("fc")||h.startsWith("fd")||h.startsWith("ff")) return true;
 const m=h.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
 if(m){const[a,b]=[+m[1],+m[2]];
  if(a===10||a===127||a===0||(a===172&&b>=16&&b<=31)||(a===192&&b===168)||(a===169&&b===254)||(a===100&&b>=64&&b<=127)||a>=240||(a===192&&b===0)||(a===198&&b===51)||(a===203&&b===0)) return true;}
 return false;
}
export function gradeFor(score:number){return score>=90?"A":score>=80?"B":score>=70?"C":score>=60?"D":score>=50?"E":"F"}
export const WEIGHTS:Record<Category,number>={TLS:25,Headers:30,DNS:15,Cookies:10,SEO:10,Accessibility:10};
export const DEDUCTIONS:Record<Severity,number>={critical:30,warning:12,notice:3,pass:0};
export function scoreFindings(findings:Finding[]){
 const cats={} as Record<Category,number>;
 (Object.keys(WEIGHTS) as Category[]).forEach(c=>{
  let s=100;findings.filter(f=>f.category===c).forEach(f=>s-=DEDUCTIONS[f.severity]);
  cats[c]=Math.max(0,Math.min(100,s));});
 const score=Math.round((Object.keys(WEIGHTS) as Category[]).reduce((a,c)=>a+cats[c]*WEIGHTS[c]/100,0));
 return{score,grade:gradeFor(score),categories:cats};
}
export function counts(findings:Finding[]):Record<Severity,number>{
 const c:Record<Severity,number>={critical:0,warning:0,pass:0,notice:0};findings.forEach(f=>c[f.severity]++);return c;
}
export function parseCookies(setCookie:string[]):CookieInfo[]{
 return setCookie.map(raw=>{const parts=raw.split(";").map(p=>p.trim());const name=parts[0].split("=")[0];
  const lower=parts.map(p=>p.toLowerCase());
  const ss=parts.find(p=>p.toLowerCase().startsWith("samesite="));
  return{name,secure:lower.includes("secure"),httpOnly:lower.includes("httponly"),sameSite:ss?ss.split("=")[1]:null};});
}
export const HEADER_LABELS:Record<string,string>={"strict-transport-security":"HSTS","content-security-policy":"Content-Security-Policy","x-frame-options":"X-Frame-Options","x-content-type-options":"X-Content-Type-Options","referrer-policy":"Referrer-Policy","permissions-policy":"Permissions-Policy"};
export function headerFindings(headers:Record<string,string|null>):Finding[]{
 return Object.entries(headers).map(([h,v])=>({id:h,category:"Headers" as Category,
  severity:(v?"pass":(h==="content-security-policy"||h==="strict-transport-security")?"critical":"warning") as Severity,
  title:v?`${HEADER_LABELS[h]} present`:`${HEADER_LABELS[h]} missing`,
  detail:v?"Header is set on the homepage response.":`Response has no ${HEADER_LABELS[h]} header.`,
  evidence:v?v.slice(0,160):"(header absent)",
  why:"Security headers instruct browsers to block common attack classes like clickjacking, MIME sniffing and downgrade attacks.",
  fix:v?"No action needed.":`Add a ${HEADER_LABELS[h]} header in your server or hosting configuration.`,
  reference:"https://owasp.org/www-project-secure-headers/"}));
}
