# Security — Breathbank

## Reporting

Please report vulnerabilities privately via GitHub Security Advisories
("Report a vulnerability" on the repository's Security tab). Do not open public issues
for security problems. A `/.well-known/security.txt` file points to the same place.

## 1. Threat model (summary)

| Asset | Threat | Mitigation |
|---|---|---|
| Server Gemini key (primary) | leaked via repo, bundle, logs or responses; abused as a free relay | Cloudflare encrypted secret `GEMINI_API_KEY`, read only inside Pages Functions; never in `dist/`, never logged, never returned; sent to Google in the `x-goog-api-key` header; same-origin check, per-IP limit, server-built prompts (§3) |
| Gemini quota / bill | scripted abuse of `/api/gemini/*` | WAF rate-limiting rule on `/api/*` and a Google Cloud quota (the real limits); best-effort in-isolate limiter; 8 KB body cap; fixed prompts and schemas |
| User's own Gemini key (optional) | leaked via logs, XSS, other origins | BYOK override only; memory by default; no logging; strict CSP; no third-party scripts; `connect-src` allow-list |
| User's household data | leaked to third parties | stays in localStorage; only nicknames/age bands/computed numbers go to Google (via our function or directly with BYOK) when AI is on |
| App integrity | XSS through AI output or user input | text-only rendering; lint bans `dangerouslySetInnerHTML` and inline `style`; Trusted Types |
| AI output | prompt injection, invented numbers | delimiters, schema lock, enum/length limits, numeric guard, per-card fallback |
| Supply chain | malicious/vulnerable dependency | minimal deps, lockfile, `npm audit`, Dependabot, CodeQL, pinned GitHub Actions SHAs |
| Repo secrets | accidental commit | `.gitignore`, gitleaks on every push and PR (full history), GitHub secret scanning + push protection |

## 2. HTTP security headers (`public/_headers`)

```
/*
  Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'none'; connect-src 'self' https://air-quality-api.open-meteo.com https://api.open-meteo.com https://geocoding-api.open-meteo.com https://generativelanguage.googleapis.com; manifest-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; object-src 'none'; upgrade-insecure-requests; require-trusted-types-for 'script'; trusted-types 'none'
  Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: no-referrer
  Permissions-Policy: geolocation=(self), camera=(), microphone=(), payment=(), usb=()
  Cross-Origin-Opener-Policy: same-origin
  Cross-Origin-Resource-Policy: same-origin
  X-DNS-Prefetch-Control: off

/assets/*
  Cache-Control: public, max-age=31536000, immutable

/index.html
  Cache-Control: no-cache
```

Notes:
- **No `'unsafe-inline'` anywhere.** Achieved by: no inline `style` attributes (lint rule),
  SVG charts using presentation attributes/classes, native `<dialog>` (no UI library that
  injects styles), Vite `build.modulePreload.polyfill: false`, and no inline scripts in
  `index.html`.
- **Trusted Types** (`require-trusted-types-for 'script'`): React renders text nodes and no
  code uses `innerHTML`, so no policy is needed. Playwright asserts zero CSP/TT violations
  on every screen of the production build served with these headers. If a dependency
  ever causes an unfixable TT violation, remove only the two Trusted Types directives,
  record why in the CHANGELOG, and keep everything else.
- Every header value must be recognised by current browsers (unknown Permissions-Policy
  features log console errors, which cost Lighthouse Best Practices points).
- `_headers` lives in `public/` so Vite copies it into `dist/`.
- `_headers` does not apply to Pages Function responses, so `server/http.ts` sets
  `Content-Type`, `Cache-Control: no-store` and `X-Content-Type-Options: nosniff` itself.
  The page calls the functions on its own origin, which `connect-src 'self'` already allows.

## 3. Gemini key: server-held by default, bring-your-own optional

A static bundle cannot hold a secret, so the key lives in a Cloudflare Pages Function.
Priority in the browser: **user's own key (if set) > server key > no AI** (built-in templates).

### 3.1 Server-held key (default)

- Stored only as the encrypted Cloudflare secret `GEMINI_API_KEY` (Production and Preview).
  Never in the repo, `wrangler.toml`, `dist/`, logs or any response. Local testing uses
  `.dev.vars` (gitignored; `.dev.vars.example` is empty).
- `GET /api/gemini/status` returns `{ enabled, model }` only.
- `POST /api/gemini/explain` and `/api/gemini/routine` run one pipeline
  (`server/handleTask.ts`): method → origin → rate limit → key configured (else 503) →
  body ≤ 8 KB → task validation → Gemini REST call → `{ result }`.
- **Not an open relay:** the browser sends data only (`context` or `description`, optional
  `model` from the allow-list). The server validates it (`ExplainContextSchema`, length caps,
  `sanitize` + `stripTags`) and builds the system prompt, user message and response schema
  itself. Client-supplied prompts or schemas are ignored.
- **Origin check:** only same-origin requests (Origin host = request host) or origins listed in
  the comma-separated `ALLOWED_ORIGINS` variable; anything else, including no Origin, gets 403.
  This stops other websites from using the endpoint through visitors' browsers. It does not
  stop scripts, which can forge the header — the limits below do that.
- **Rate limits:** `server/rateLimit.ts` allows 20 requests per 10 minutes per
  `CF-Connecting-IP`, but only within one Worker isolate (best effort). **The real limits are:**
  1. a Cloudflare WAF rate-limiting rule on `/api/*` (for example 30 requests per minute per IP,
     block for 10 minutes), and
  2. a Google Cloud quota on the Generative Language API for the project that owns the key
     (requests per minute and per day), plus a billing budget alert.
- The key is sent to Google in the `x-goog-api-key` header, never in the URL. Upstream errors
  map to `rejected` / `rate-limited` / `upstream`; the upstream body is never forwarded.
- The browser still runs the schema, id and numeric guards on every server result.

### 3.2 Own key (optional override)

- Shown in Settings under "Use my own key instead (optional)" when the site provides AI, or as
  the main form when it does not.
- Stored in memory; persisted to `sessionStorage` (this tab only) **only** if the user ticks
  "Remember for this tab". Never `localStorage`, cookies, IndexedDB or the URL.
- Sent only to `https://generativelanguage.googleapis.com` by the official SDK (request
  header, not query string). CSP blocks every other destination.
- Never logged; error messages are passed through `redactKey()`.
- "Forget key" wipes memory and sessionStorage; closing the tab clears it.

**Residual risk (stated plainly):** a user's own key can be read by any script running in the
page; this is mitigated, not eliminated, by the strict CSP, Trusted Types, zero third-party
scripts and text-only rendering. The server key never reaches the page, but anyone who can
reach the site can spend its quota within the limits above, so set the WAF rule and the
Google quota before sharing the URL.

## 4. Input and output validation

| Boundary | Validation |
|---|---|
| User input (forms) | Zod schemas; length caps; numeric ranges; control/zero-width chars stripped |
| Persisted state | versioned Zod schema on load; invalid → discarded with notice |
| Open-Meteo responses | Zod; equal-length arrays; physical bounds |
| Gemini responses | JSON parse → Zod → id/enum checks → numeric guard → text-only render |
| Geolocation | rounded to 2 dp; India bounding-box check |

## 5. Privacy

No accounts, cookies, analytics or trackers. Nothing leaves the browser except: forecast
requests (coordinates to Open-Meteo), geocoding queries, and — only with AI on — the
city name, nicknames, age bands, a sensitivity flag, computed numbers and (for "Describe your
day") the text you typed — to this site's `/api/gemini/*` function, which forwards it to Google,
or straight to Google with your own key. Coordinates and real names are never sent. The function keeps nothing. "Clear my data" removes everything local.

## 6. Supply chain and CI

- Exact versions in `package-lock.json`; `npm ci` in CI.
- CI (`.github/workflows/`): `npm audit --audit-level=high --omit=dev`, gitleaks, CodeQL
  (javascript-typescript, security-extended),
  Dependabot (npm + GitHub Actions, weekly), Actions pinned by commit SHA,
  `permissions: contents: read` by default.
- No `postinstall` scripts of our own; review new dependencies (ADR entry required).

## 7. Checklist before each submission

- [ ] `gitleaks detect` clean on full history.
- [ ] `npm audit --omit=dev` shows no high/critical.
- [ ] Production build served with `_headers`: zero CSP/TT violations (Playwright).
- [ ] securityheaders.com grade A+ for the deployed URL; Mozilla Observatory A+.
- [ ] Key never visible in Network tab URLs, console, or error toasts (manual check).
- [ ] `GEMINI_API_KEY` is an encrypted secret (Production + Preview); `GET /api/gemini/status`
      shows `enabled: true` and no key; `grep -r` of `dist/` finds no key.
- [ ] WAF rate-limiting rule on `/api/*` and Google Cloud quota + budget alert are in place.
