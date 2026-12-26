// License architecture (interface only in MVP — no payment provider connected).
export type Plan="free"|"developer"|"agency";
export interface License{plan:Plan;key:string|null;activatedAt:string|null;domains:number}
export const PLANS:Record<Plan,{name:string;price:number;domains:number;features:string[]}>={
 free:{name:"Free",price:0,domains:1,features:["Unlimited scans","Full findings report","JSON/CSV export"]},
 developer:{name:"Developer",price:19,domains:10,features:["Everything in Free","10 saved domains","Branded PDF reports","Scan comparison"]},
 agency:{name:"Agency",price:49,domains:Infinity,features:["Everything in Developer","Unlimited domains","White-label reports","Priority support"]}};
export function validateLicenseKey(key:string):{valid:boolean;plan:Plan|null;reason:string}{
 const m=key.trim().toUpperCase().match(/^SCP-(DEV|AGY)-([A-Z0-9]{4})-([A-Z0-9]{4})-([A-Z0-9]{4})$/);
 if(!m)return{valid:false,plan:null,reason:"Key format must be SCP-DEV-XXXX-XXXX-XXXX or SCP-AGY-…"};
 const body=(m[2]+m[3]+m[4]).split("").reduce((a,c)=>a+c.charCodeAt(0),0);
 if(body%7!==0)return{valid:false,plan:null,reason:"Checksum mismatch — key not recognised."};
 return{valid:true,plan:m[1]==="DEV"?"developer":"agency",reason:"Format and checksum valid. Server activation required in production."};
}
export function canAddDomain(license:License,current:number){return current<PLANS[license.plan].domains}
