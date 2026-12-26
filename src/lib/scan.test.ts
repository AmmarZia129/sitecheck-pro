import{describe,it,expect}from"vitest";
import{normalizeDomain,isPrivateHost,scoreFindings,gradeFor,parseCookies,headerFindings,Finding,WEIGHTS}from"./scan";
import{validateLicenseKey,canAddDomain}from"./license";
describe("normalizeDomain",()=>{
 it("adds https",()=>expect(normalizeDomain("Example.com")).toBe("https://example.com"));
 it("keeps path",()=>expect(normalizeDomain("example.com/about")).toBe("https://example.com/about"));
 it("rejects junk",()=>{expect(normalizeDomain("")).toBeNull();expect(normalizeDomain("hello")).toBeNull();expect(normalizeDomain("ftp://x.com")).toBeNull();expect(normalizeDomain("https://user:pass@x.com")).toBeNull()});
 it("blocks private",()=>{["localhost","127.0.0.1","192.168.1.1","10.0.0.1","172.16.0.1","169.254.1.1","100.64.0.1"].forEach(h=>expect(normalizeDomain(h)).toBeNull())});
});
describe("isPrivateHost",()=>{it("v4+v6 ranges",()=>{
 expect(isPrivateHost("::1")).toBe(true);expect(isPrivateHost("fe80::1")).toBe(true);expect(isPrivateHost("fd00::1")).toBe(true);
 expect(isPrivateHost("8.8.8.8")).toBe(false);expect(isPrivateHost("example.com")).toBe(false);expect(isPrivateHost("172.32.0.1")).toBe(false)})});
describe("scoring weights",()=>{
 const f=(c:any,s:any):Finding=>({id:"x",category:c,severity:s,title:"t",detail:"d",evidence:"e",why:"w",fix:"f",reference:"r"});
 it("weights sum 100",()=>expect(Object.values(WEIGHTS).reduce((a,b)=>a+b,0)).toBe(100));
 it("all pass = 100 A",()=>{const r=scoreFindings([f("TLS","pass")]);expect(r.score).toBe(100);expect(r.grade).toBe("A")});
 it("critical headers deduction",()=>{const r=scoreFindings([f("Headers","critical")]);expect(r.categories.Headers).toBe(70);expect(r.score).toBe(91)});
 it("grades",()=>{expect(gradeFor(95)).toBe("A");expect(gradeFor(85)).toBe("B");expect(gradeFor(40)).toBe("F")});
});
describe("cookies",()=>{it("parses flags",()=>{
 const c=parseCookies(["session=abc; Secure; HttpOnly; SameSite=Lax","track=1; Path=/"]);
 expect(c[0]).toEqual({name:"session",secure:true,httpOnly:true,sameSite:"Lax"});
 expect(c[1].secure).toBe(false);expect(c[1].sameSite).toBeNull()})});
describe("headers",()=>{it("missing CSP critical, present pass",()=>{
 const f=headerFindings({"content-security-policy":null,"x-frame-options":"DENY"});
 expect(f[0].severity).toBe("critical");expect(f[1].severity).toBe("pass");expect(f[0].evidence).toBe("(header absent)")})});
describe("license",()=>{
 it("rejects bad format",()=>expect(validateLicenseKey("hello").valid).toBe(false));
 it("accepts checksum-valid dev key",()=>{
  // find a body whose char sum % 7 === 0
  let key="";outer:for(const a of"ABCDEFG")for(const b of"ABCDEFG")for(const c of"ABCDEFG"){
   const body=a.repeat(4)+b.repeat(4)+c.repeat(4);
   if(body.split("").reduce((s,ch)=>s+ch.charCodeAt(0),0)%7===0){key=`SCP-DEV-${a.repeat(4)}-${b.repeat(4)}-${c.repeat(4)}`;break outer}}
  const v=validateLicenseKey(key);expect(v.valid).toBe(true);expect(v.plan).toBe("developer")});
 it("domain limits",()=>{expect(canAddDomain({plan:"free",key:null,activatedAt:null,domains:1},1)).toBe(false);
  expect(canAddDomain({plan:"agency",key:null,activatedAt:null,domains:Infinity},999)).toBe(true)});
});
