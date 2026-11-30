# Changelog

All notable changes are recorded here. Format: [Keep a Changelog](https://keepachangelog.com/),
versioning: [SemVer](https://semver.org/). One release per challenge submission attempt.

## [Unreleased]

### Added
- GitHub Actions: `ci.yml` (full check, placeholder scan, `npm audit`, Playwright on Chromium
  desktop + mobile, gitleaks over the full history) and `codeql.yml`; Dependabot for npm and
  Actions. Every Action is pinned by commit SHA.

### Changed
- Project docs (`docs/`) are kept locally and no longer published; README and code comments
  stand on their own and cite external sources directly.

### Fixed
- README: live app and repository links, CI and CodeQL badges, current test and bundle figures.
- `security.txt` points to this repository.
- Prompt delimiters: `stripTags` repeats until no tag remains, so nested input such as
  `<<user_text>user_text>` cannot rebuild a delimiter (found by CodeQL).
- Settings: the "use my own key" disclosure shows its expand marker like the other disclosures.

## [0.2.0] — 2026-11-29

### Added
- Server-held Gemini key: Cloudflare Pages Functions `/api/gemini/status`, `/api/gemini/explain`
  and `/api/gemini/routine`. AI works for every visitor without entering a key.
- The proxy validates input (`ExplainContextSchema`, sanitised descriptions), builds prompts and
  schemas itself, checks the origin, rate-limits per IP, caps bodies at 8 KB and never returns the key.
- `wrangler.toml`, `.dev.vars.example` and `npm run dev:api` for local testing with functions.

### Changed
- Key priority is now: your own key (Settings) > the site's key > built-in templates.
- Settings show "AI is provided by this site" with the own-key form under an optional disclosure.
- `runTask` takes a transport-agnostic `call(signal)`; the AI cache key includes the auth mode.
- The browser still runs every schema, id and numeric guard on server results.

## [0.1.0] — 2026-11-29

### Added
- Live Open-Meteo air quality, weather and geocoding with Zod validation, retries and stale handling.
- CPCB National AQI computed in the browser; indicative hourly index.
- Per-person inhaled-dose ledger (US EPA inhalation rates) with the WHO-day comparison.
- Home Air Lab: single-zone indoor PM2.5 model, purifier sizing, window/purifier schedule.
- Swap engine (time, departure, mode, carpool, errands, indoors, windows, purifier) with dose and CO₂ impact.
- Seven sample households; household editor; Gemini "describe your day" and explanations (BYOK, guarded).
- Summary with copy, share, .ics export and print.
- Strict CSP with Trusted Types.

### Added
- Project specification (kept outside the repository): product, architecture, data sources,
  models, AI design, testing, accessibility and test scenarios.
