# Security — Breathbank

## Reporting

Please report vulnerabilities privately via GitHub Security Advisories
("Report a vulnerability" on the repository's Security tab). Do not open public issues
for security problems. A `/.well-known/security.txt` file points to the same place.

## 1. Threat model (summary)

| Asset | Threat | Mitigation |
|---|---|---|
| User's Gemini key | leaked via repo, logs, XSS, other origins | BYOK; memory by default; no logging; strict CSP; no third-party scripts; `connect-src` allow-list |
| User's household data | leaked to third parties | stays in localStorage; only nicknames/age bands/computed numbers go to Google when AI is on |
| App integrity | XSS through AI output or user input | text-only rendering; lint bans `dangerouslySetInnerHTML` and inline `style`; Trusted Types |
| AI output | prompt injection, invented numbers | delimiters, schema lock, enum/length limits, numeric guard, per-card fallback |
| Supply chain | malicious/vulnerable dependency | minimal deps, lockfile, `npm audit`, Dependabot, CodeQL, pinned GitHub Actions SHAs |
| Repo secrets | accidental commit | `.gitignore`, gitleaks in CI and pre-commit, GitHub secret scanning + push protection |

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
  record why in `docs/ARCHITECTURE.md §8`, and keep everything else.
- Every header value must be recognised by current browsers (unknown Permissions-Policy
  features log console errors, which cost Lighthouse Best Practices points).
- `_headers` lives in `public/` so Vite copies it into `dist/`.

## 3. Gemini key (bring your own key)

The brief requires a frontend-only app and forbids committed secrets. A static bundle
cannot hold a secret, so each user supplies their own key.

- Stored in memory; persisted to `sessionStorage` (this tab only) **only** if the user ticks
  "Remember for this tab". Never `localStorage`, cookies, IndexedDB or the URL.
- Sent only to `https://generativelanguage.googleapis.com` by the official SDK (request
  header, not query string). CSP blocks every other destination.
- Never logged; error messages are passed through `redactKey()`.
- "Forget key" wipes memory and sessionStorage; closing the tab clears it.
- In-app guidance: create a key restricted to the Gemini API, set a quota, and treat it
  as personal.

**Residual risk (stated plainly):** any script running in the page could read the key.
This is mitigated, not eliminated, by the strict CSP, Trusted Types, zero third-party
scripts and text-only rendering. Production deployments serving many users should move
the call behind a server-side proxy holding a server key; that is out of scope for this
frontend-only challenge build.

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
data listed in `docs/AI_DESIGN.md §9`. "Clear my data" removes everything local.

## 6. Supply chain and CI

- Exact versions in `package-lock.json`; `npm ci` in CI.
- CI: `npm audit --audit-level=high --omit=dev`, gitleaks, CodeQL (javascript-typescript),
  Dependabot (npm + GitHub Actions, weekly), Actions pinned by commit SHA,
  `permissions: contents: read` by default.
- No `postinstall` scripts of our own; review new dependencies (ADR entry required).

## 7. Checklist before each submission

- [ ] `gitleaks detect` clean on full history.
- [ ] `npm audit --omit=dev` shows no high/critical.
- [ ] Production build served with `_headers`: zero CSP/TT violations (Playwright).
- [ ] securityheaders.com grade A+ for the deployed URL; Mozilla Observatory A+.
- [ ] Key never visible in Network tab URLs, console, or error toasts (manual check).
