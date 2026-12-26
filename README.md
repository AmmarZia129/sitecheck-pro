# SiteCheck Pro

**Know What's Happening Behind Your Website.** Passive, defensive pre-launch
website health & security checker: enter a domain, watch modules scan live
(TLS, security headers, DNS, cookies, SEO, links, accessibility), and get a
scored report with evidence, why-it-matters and exact fixes.

## Features
- Landing, auth (local demo mode; Supabase-ready via env), dashboard with real
  saved-scan stats/chart/comparison, scanner with honest per-module progress,
  reports with PDF(print)/JSON/CSV export and previous-scan comparison,
  history search/filter/delete, saved domains, settings (profile, theme,
  AI config, report branding, license, data/privacy), pricing, docs, admin.
- Real scans only — live fetch, TLS inspection, DNS A/AAAA/MX/NS/TXT/CAA,
  cookie flags, up to 20 internal links. Nothing simulated.
- Scoring (deterministic): TLS 25 · Headers 30 · DNS 15 · Cookies 10 ·
  SEO 10 · Accessibility 10; critical −30, warning −12, notice −3 per category.
- Storage: IndexedDB (localStorage fallback). Dark/light themes persisted.
- Optional Gemini explanations via server `GEMINI_API_KEY` with built-in
  fallback; AI never invents findings or changes scores.
- Pricing: Free / Developer $19 / Agency $49 one-time (license-key activation;
  checkout not connected in MVP).

## Scanner safety (SSRF)
URL parsing + scheme allowlist; localhost/private/link-local/reserved IPv4 &
IPv6 blocked; DNS answers and every redirect hop re-validated; timeouts,
3 MB homepage cap, rate limit (20/min/IP) and concurrency limit (4).

## Disclaimer
Passive configuration checks only. SiteCheck Pro can never guarantee a website
is secure or compliant; results are guidance, not a professional audit.

## Run / deploy
```bash
npm install && npm run dev
```
Deploy the folder to Vercel (free tier, no env vars required). Optional vars
are documented in `.env.example`. Admin access comes only from the server-side
`ADMIN_EMAILS` variable — there is no hardcoded admin.
