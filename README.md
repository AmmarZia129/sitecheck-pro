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

## Supabase integration (AstroCheck Pro accounts)

Without env vars the app runs in clearly-labelled **local demo mode**
(IndexedDB history, local accounts). With Supabase configured: real
email/password auth, email verification required before dashboard, password
reset, per-user cloud check history, admin panel.

### Required environment variables
| Variable | Where |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Browser + server |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Browser + server (RLS protects data) |
| `NEXT_PUBLIC_SITE_URL` | `https://sitecheck-pro-ebon.vercel.app` |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server only** — never `NEXT_PUBLIC_`, never in browser |

Set them locally in `.env.local` and in Vercel → Project → Settings →
Environment Variables, then redeploy. No custom domain required.

### Database setup
1. Create a Supabase project.
2. Run `supabase/migrations/0001_sitecheck.sql` (SQL editor or `supabase db push`).
   Creates `sitecheck_profiles`, `sitecheck_check_runs`, `sitecheck_check_results`, `sitecheck_user_preferences`,
   `sitecheck_admin_activity`, RLS (users only access their own records), signup trigger.
3. Make yourself admin:
   `update public.sitecheck_profiles set role='admin' where email='you@example.com';`

### Auth URL configuration
Supabase → Authentication → URL Configuration:
- Site URL: `https://sitecheck-pro-ebon.vercel.app`
- Redirect URLs:
  - `https://sitecheck-pro-ebon.vercel.app/auth/callback`
  - `https://sitecheck-pro-ebon.vercel.app/auth/callback?next=/dashboard`
  - `https://sitecheck-pro-ebon.vercel.app/auth/callback?next=/reset-password`
  - `http://localhost:3000/auth/callback` (local dev)
- Enable "Confirm email" in Authentication → Providers → Email.

### Branded emails (AstroCheck Pro)
Templates in `supabase/email-templates/` (`confirm-signup.html`,
`reset-password.html`, `email-change.html`) — paste into Supabase →
Authentication → Email Templates. Dark navy/white/blue, uses
`{{ .ConfirmationURL }}`. Development uses Supabase's default sender;
**the sender address cannot be changed without configuring a supported
SMTP provider** (and a verified custom domain for SPF/DKIM). Templates are
ready for that future domain.

### Test checklist
- [ ] Register → verification email arrives with AstroCheck Pro branding
- [ ] Dashboard blocked before verification; verify link → lands on dashboard
- [ ] Login / logout; session persists on refresh
- [ ] Forgot password → reset link → new password → dashboard
- [ ] Run scan while logged in → appears in History (search/sort/paginate/delete)
- [ ] Second account cannot see first account's checks (RLS)
- [ ] Admin tab visible only for `role='admin'`; non-admin API call returns 403
- [ ] Admin suspend/role change writes `sitecheck_admin_activity` audit row
- [ ] No service-role key in browser bundle / network responses

### Shared Supabase project arrangement
This deployment reuses the existing **AstroPages Supabase project**
(ref `wrqkrylsmrwjhqalfsgg`) instead of a separate project. All SiteCheck
tables are prefixed `sitecheck_` (`sitecheck_profiles`,
`sitecheck_check_runs`, `sitecheck_check_results`,
`sitecheck_user_preferences`, `sitecheck_admin_activity`) so they cannot
collide with AstroPages tables. Auth users are shared (`auth.users` is
common): the same account works on both products, the SiteCheck signup
trigger (`on_auth_user_created_sitecheck`) only inserts SiteCheck rows and
does not touch AstroPages' trigger/tables, and the migration backfills
SiteCheck profiles for pre-existing AstroPages users. Admin role lives in
`sitecheck_profiles.role`, independent of AstroPages admin status.
Auth Site URL/redirects must include BOTH products' URLs in the shared
project settings — add SiteCheck's without removing AstroPages'.
