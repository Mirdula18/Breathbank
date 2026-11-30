# Breathbank

**Spend your air wisely.** Breathbank keeps a daily ledger of the smog each person in your
household breathes in — worked out from the **live** hourly air-quality forecast for
anywhere in India — and shows the swaps that cut it: when to go out, how to commute, when
to open the windows, when to run the purifier. Every swap shows **dose saved** and
**CO₂ saved**, and why.

> Built for **Prompt Wars Virtual — Challenge 6: Urban Air Quality Assistant**.

- **Live app:** https://breathbank.pages.dev
- **Try it in one click:** pick a sample household (parent, senior, commuter, student and more)
  on the start screen; the live forecast for its city loads automatically.

[![CI](https://github.com/Mirdula18/Breathbank/actions/workflows/ci.yml/badge.svg)](https://github.com/Mirdula18/Breathbank/actions/workflows/ci.yml)
[![CodeQL](https://github.com/Mirdula18/Breathbank/actions/workflows/codeql.yml/badge.svg)](https://github.com/Mirdula18/Breathbank/actions/workflows/codeql.yml)

## Why a ledger?

An AQI number tells you how dirty the air is. It doesn't tell you what a choice is worth.
Breathbank works out **inhaled dose** — concentration × breathing rate × time, per person —
and compares it with a **WHO-day**: what that person would breathe in over the same day if
the air met the WHO 24-hour guideline (15 µg/m³). "Aarav: 6.2× WHO-day" is something a
parent can act on.

## Challenge requirements → features

| Requirement | Breathbank |
|---|---|
| Live outdoor air quality from a free public API | Open-Meteo Air Quality + Weather, fetched at runtime |
| No mock or AI-generated AQI | CPCB AQI computed in code from live concentrations; AI never outputs numbers |
| Source and timestamp visible | Source, forecast hour (IST) and fetch time on every screen |
| Low-emission daily routines | Time-shift, departure-shift, mode-shift, carpool and errand-batching swaps |
| Indoor air guidance | Home Air Lab (hour-by-hour indoor PM2.5), window and purifier schedules, sizing check |
| Why + impact for every action | Every swap: reason with live numbers, Δdose (µg, %), ΔCO₂ (kg), source |
| Personalised | Household members, ages, sensitivities, routines, home, feasible commute modes |
| Personas | Parent, senior, commuter, student sample households |
| Pan-India | Search any Indian place, use GPS, or pick from 8 regional cities |
| Desktop and mobile | Responsive from 320 px; tested on desktop and mobile viewports |

## How it works

```
Location ─► Open-Meteo (live) ─► CPCB AQI · hourly PM2.5
                                    │
Household + day + home ─────────────┼─► dose per person (EPA inhalation rates)
                                    ├─► Home Air model (indoor PM2.5 by hour)
                                    └─► swap engine ─► Δdose, ΔCO₂ ─► ranked swaps
                                                          │
          Gemini (site key via /api, or your own) ────────┴─► plain-language "why" (EN / हिन्दी)
```

**Code computes, Gemini words.** Every number comes from a live API response or a pure,
unit-tested function. Gemini only (1) turns "describe your day" text into a draft routine
you confirm, and (2) explains swaps using numbers it is given — a guard rejects any number
it didn't receive. AI works out of the box with the site's key, held as a Cloudflare
secret in a Pages Function; you can use your own key instead. Without either, the whole app
works with built-in explanations.

Code layout: `src/domain` (pure, deterministic formulas) → `src/services` (Open-Meteo and Gemini
transport with Zod parsing) → `src/ai` (prompts, schemas, guards) → `src/features` (React UI).
`server/` and `functions/` hold the Cloudflare Pages Functions for the site-held key.

## Run locally

```bash
git clone https://github.com/Mirdula18/Breathbank.git
cd Breathbank
npm ci
npm run dev          # http://localhost:5173
```
No environment variables or API keys are needed: `npm run dev` has no Pages Functions, so the
app runs without server AI. To try AI features there, open **Settings → Gemini key** and paste
your own key (kept in memory for this tab only).

To run the Pages Functions with a server key locally:

```bash
cp .dev.vars.example .dev.vars   # gitignored — put your key after GEMINI_API_KEY=
npm run dev:api                  # build, then wrangler pages dev dist (http://localhost:8788)
```

Delete or empty `.dev.vars` before `npm run e2e`: the end-to-end tests expect no server key.

Requires Node (see `.nvmrc`). Full check: `npm run check`. End-to-end: `npm run e2e`.

## Deploy (Cloudflare Pages)

1. **Workers & Pages → Create → Pages → Connect to Git**, pick this repo.
   Build command `npm run build`, output directory `dist`.
2. **Settings → Variables and Secrets** — add for **both Production and Preview**:
   - `GEMINI_API_KEY` = your key, type **Secret** (encrypted)

   Plain variables come from `wrangler.toml` (the dashboard only manages secrets for this
   project), and the Node version comes from `.nvmrc`.

   Or from a terminal: `npx wrangler pages secret put GEMINI_API_KEY --project-name breathbank`
   (this sets Production; add the Preview copy in the dashboard). `GEMINI_MODEL` comes from
   `wrangler.toml`; never put the key there.
3. Optional: `ALLOWED_ORIGINS` (comma-separated) if another origin, such as a custom domain
   in front of a different host, must call `/api/gemini/*`. Same-origin calls need nothing.
4. Redeploy (secrets apply to new deployments), then check
   `https://<your-site>/api/gemini/status` returns `{"enabled":true,…}` and no key.
5. Limit spend before sharing the URL: a WAF rate-limiting rule on `/api/*` and a quota +
   budget alert on the Google Cloud project that owns the key (see [SECURITY.md](SECURITY.md) §3).

## Quality

- **Code quality:** strict TypeScript; lint budgets as errors (complexity ≤ 8, functions ≤ 50
  lines, files ≤ 200 lines); layered architecture enforced by lint; CI runs every check on each push.
- **Security:** no secrets in the repo; strict CSP with no `unsafe-inline` and Trusted Types;
  Gemini key held as a Cloudflare secret behind a closed proxy (own key optional, memory only);
  validated inputs and AI outputs; CI runs CodeQL, gitleaks and `npm audit`, with Actions
  pinned by commit SHA and Dependabot updates. [SECURITY.md](SECURITY.md)
- **Testing:** 269 unit, property and component tests (99.6 % line coverage; 100 % in the
  domain layer) plus Playwright journeys on desktop and mobile with axe and CSP checks.
- **Accessibility:** WCAG 2.2 AA; axe-clean on every screen; full keyboard; tables behind
  every chart.
- **Efficiency:** no UI/chart/icon libraries; the AI layer loads only when AI is used and the
  SDK only with your own key; initial JS 118.29 KB gzip, CSS 5.1 KB.

## Data sources and attribution

Weather and air-quality data by [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0), based
on Copernicus Atmosphere Monitoring Service (CAMS) forecasts. Values are **model estimates**
(~45 km grid), not monitoring-station readings. Place names: GeoNames.
Inhalation rates: US EPA Exposure Factors Handbook (2011), Table 6-2. Health guidance: CPCB,
MoHFW/NCDC 2024 advisory, WHO 2021. Emission factors: India GHG Program (2015).

## How GenAI was used

- **Building:** developed with Claude Code from written specifications (prompt-driven
  development). Runtime prompts are versioned in code (`PROMPT_VERSION`, part of the AI cache key).
- **Runtime:** Gemini (`gemini-3.5-flash-lite` by default) for routine parsing and
  explanations, under schema validation and a numeric guard.

## Disclaimer

Breathbank gives general wellbeing information, not medical advice. If anyone has trouble
breathing, chest pain or other worrying symptoms, contact a doctor or emergency services.

## License

MIT — see [LICENSE](LICENSE).
