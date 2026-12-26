import{Nav,Footer}from"@/components/Shell";
const sections:[string,string[]][]=[
 ["Getting started",["Enter any public domain on the homepage or Scanner page. Modules run live one by one — TLS, headers, DNS, cookies, SEO, links, accessibility — then your report opens with score, evidence and fixes."]],
 ["Scoring",["Deterministic weights: TLS 25, Headers 30, DNS 15, Cookies 10, SEO 10, Accessibility 10. Within a category, critical findings deduct 30, warnings 12, notices 3 (floor 0). Grades: A ≥90, B ≥80, C ≥70, D ≥60, E ≥50, F below."]],
 ["What we check",["SSL validity/protocol/expiry and HTTP→HTTPS redirect; CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy; DNS A/AAAA/MX/NS/TXT/CAA with SPF/DMARC; cookie Secure/HttpOnly/SameSite flags; SEO title/meta/H1/canonical/OG/robots/sitemap/viewport; up to 20 internal links; alt text, lang, labels, heading order."]],
 ["Limitations",["Passive checks only — no login, no exploitation, no JavaScript execution. Cookies set by scripts or after login are invisible. Link checks sample the homepage only. A high score can never guarantee a site is secure or compliant."]],
 ["Security of the scanner",["URLs are parsed and validated; localhost, private, link-local and reserved IPv4/IPv6 ranges are blocked; DNS answers and every redirect hop are re-validated; requests time out and homepage size is capped; rate and concurrency limits apply."]],
 ["Data & privacy",["History, domains and preferences live in your browser's IndexedDB. Optional AI explanations use a server-side GEMINI_API_KEY and never change scores; without it, built-in explanations are used."]],
 ["Licenses & plans",["Free (1 saved domain), Developer $19 one-time (10 domains, branded reports), Agency $49 one-time (unlimited, white-label). Keys look like SCP-DEV-XXXX-XXXX-XXXX and activate in Settings; production activation is server-verified."]],
 ["Self-hosting",["Set the variables in .env.example (all optional): GEMINI_API_KEY, GEMINI_MODEL, ADMIN_EMAILS, NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY. Deploy to Vercel's free tier with no other setup."]]];
export default function Docs(){
 return<div className="min-h-screen"><Nav/><main className="max-w-3xl mx-auto px-4 py-14">
  <h1 className="text-4xl font-extrabold">Documentation</h1>
  {sections.map(([t,ps])=><section key={t} className="card p-6 mt-5"><h2 className="font-bold text-lg">{t}</h2>
   {ps.map(p=><p key={p} className="muted text-sm mt-2 leading-relaxed">{p}</p>)}</section>)}
 </main><Footer/></div>;
}
