# Architecture — Breathbank

## 1. Shape

A static single-page app (React + Vite) on Cloudflare Pages. No server code, no Pages
Functions, no database. The browser talks to exactly two origins families:
Open-Meteo (keyless) and Google's Generative Language API (user's own key, optional).

```
┌──────────────────────────── Browser ─────────────────────────────┐
│  features/* (React)                                               │
│     │ hooks                                                       │
│     ▼                                                             │
│  ai/* ──────────────► services/gemini ─────► generativelanguage   │
│     │                                         .googleapis.com     │
│     ▼                                                             │
│  domain/* (pure) ◄── services/openMeteo ───► *.open-meteo.com     │
│                                                                   │
│  stores (Zustand): location, household, home, swaps, settings     │
│  cache: TanStack Query (memory) + localStorage (profile only)     │
└───────────────────────────────────────────────────────────────────┘
```

## 2. Folder structure

```
src/
  app/            App.tsx, Providers.tsx, ErrorBoundary.tsx, AppShell.tsx
  domain/
    shared/       result.ts, time.ts, units.ts, numbers.ts
    aqi/          constants.ts, subIndex.ts, rolling.ts, nationalAqi.ts, hourlyIndex.ts
    dose/         inhalationRates.ts, microenvironment.ts, slots.ts, dose.ts
    homeAir/      constants.ts, massBalance.ts, purifierSizing.ts
    impact/       emissionFactors.ts, speeds.ts, co2.ts
    routine/      types.ts, schema.ts, fillGaps.ts, validate.ts
    household/    types.ts, schema.ts
    ledger/       buildLedger.ts, types.ts
    swaps/        generators/{timeShift,departureShift,modeShift,carpool,errandBatch,
                  moveIndoors,sealWindows,ventilate,purifier}.ts,
                  generateSwaps.ts, evaluateSwap.ts, rank.ts, applySwaps.ts, exclusivity.ts
    verdicts/     outdoorVerdict.ts, maskAdvice.ts
    templates/    swapWhy.ts, summary.ts        (rule-based text, en + hi)
  services/
    http.ts                   fetch with timeout, retry (2×, backoff), Result
    openMeteo/                airQuality.ts, weather.ts, geocoding.ts, schemas.ts
    gemini/                   client.ts (lazy SDK import), keyStore.ts, errors.ts
  ai/
    shared/                   sanitize.ts, numericGuard.ts, cache.ts, rateLimit.ts
    parseRoutine/             prompt.ts, schema.ts, guard.ts, run.ts
    explainSwaps/             prompt.ts, schema.ts, guard.ts, run.ts, merge.ts
  features/
    location/   household/   describeDay/   airHeader/   ledger/
    swaps/      homeLab/     summary/       settings/    dataSource/
  ui/           Button, Card, Field, Select, Switch, Dialog (native), Disclosure,
                BandBadge, StackedBar, LineChart, DataTable, SkipLink, LiveRegion
  stores/       location.ts, household.ts, home.ts, swaps.ts, settings.ts
  i18n/         en.ts, hi.ts (AI/template output strings), types.ts
  styles/       index.css (Tailwind + tokens)
tests/
  unit/  component/  e2e/  fixtures/  msw/  property/
public/
  _headers  _redirects  manifest.webmanifest  icons/  .well-known/security.txt
```

## 3. Data flow

```
1. Location chosen ──► useForecast(lat,lon)
      └─ TanStack Query: [airQuality, weather] in parallel, staleTime 30 min
      └─ Zod-parse ─► HourlySeries
2. Pure pipeline (memoised with useMemo on stable inputs):
      HourlySeries + now          ─► nationalAqi(), hourlyIndex()        → AirSummary
      HourlySeries + home          ─► simulateHome()                      → C_home[24]
      routine + household + C_*   ─► buildLedger()                       → Ledger
      Ledger ctx                   ─► generateSwaps() ─► evaluateSwap() ─► rank() → Swap[]
      accepted swap ids            ─► applySwaps() ─► buildLedger()       → Ledger'
3. Text layer:
      no key  ─► templates/swapWhy  (en|hi)
      key     ─► ai/explainSwaps.run(context) ─► schema ─► guard ─► merge onto cards
                 (per-card fallback to template on any failure)
4. Render: AirHeader, LedgerView, SwapList, HomeLab, Summary — source + timestamps always visible.
```

`buildLedger` is the single source of truth: swaps are evaluated by re-running it with the
swap applied, never by bespoke delta maths.

## 4. State

| Store | Contents | Persisted |
|---|---|---|
| `location` | name, lat, lon (2 dp), admin1 | localStorage |
| `household` | members, routines | localStorage |
| `home` | area, height, purifier, window schedule | localStorage |
| `swaps` | accepted swap ids for the selected date | localStorage |
| `settings` | AI language, model id, rememberKey flag | localStorage |
| key | Gemini key | **memory**; sessionStorage only if `rememberKey` |

All persisted state is versioned (`schemaVersion`) and Zod-validated on load; invalid
state is discarded with a polite notice, never crashes.

## 5. Caching and efficiency

- Forecast: TanStack Query, key `['forecast', lat, lon]`, staleTime 30 min, gcTime 2 h,
  refetch on window focus only if stale.
- Geocoding: debounced 300 ms, AbortController cancels in-flight requests, min 2 chars.
- AI: cache key = `promptVersion | modelId | user message` (the context JSON, which includes the
  language); in-memory LRU (20 entries). One `explainSwaps` call per ledger state change, debounced
  1.5 s after the last toggle; minimum 20 s between calls (client rate limit).
- Code splitting: `ai/*` (prompts, schemas, guards) and `@google/genai` load only when a key is
  used (`features/ai/loadAi.ts`); `features/homeLab` and `features/summary` are lazy chunks.
  Measured: initial JS 117.65 KB gzip (budget 120 KB), CSS 4.86 KB.
- No chart/UI/icon libraries; SVG components; system fonts.

## 6. Error and degradation matrix

| Failure | Behaviour |
|---|---|
| Open-Meteo timeout / 5xx | 2 retries with backoff; then last good data (if < 6 h) with "Stale since hh:mm", else error card with Retry |
| Partial pollutant data | AQI shows "not computable (CPCB rule)" + raw values; dose still computed from PM2.5 |
| PM2.5 missing for some hours | those hours skipped, member flagged `partial` |
| Geolocation denied/unavailable | message + search focused |
| No Gemini key | full app; templates; "Describe your day" shows add-key prompt |
| Gemini 400/401/403 | "Key rejected" in settings; key not echoed; templates used |
| Gemini 429 | toast with retry-after; templates used; no automatic retry loop |
| AI schema/guard failure | per-card template fallback; dev-only console diagnostics |
| Unexpected render error | ErrorBoundary per feature region, with "Reload this section" |

## 7. Internationalisation

UI chrome: English (`i18n/en.ts`, typed keys; missing key = type error).
AI and template output: English or Hindi (`i18n/hi.ts` for templates; prompt specifies
language for Gemini). Hindi text is wrapped in an element with `lang="hi"`.

## 8. Decisions (ADRs)

| # | Decision | Why |
|---|---|---|
| 001 | React + Vite, not Next.js | Pure SPA, no SSR need; plain static output for Pages; native Vitest |
| 002 | No server code (no Pages Functions) | Brief asks frontend-only; one runtime keeps code simpler and smaller |
| 003 | BYOK Gemini key, memory by default | No secret can live in a static bundle; residual risk documented in SECURITY.md |
| 004 | `@google/genai` SDK, lazy-loaded | Official SDK, typed structured output; zero cost for users without a key |
| 005 | Ledger re-computation for swap impact | One source of truth; trivially testable; fast enough (< 50 ms) |
| 006 | No UI/chart/icon libraries; native `<dialog>` | Bundle budget, and no runtime inline styles → strict CSP |
| 007 | CPCB AQI computed client-side | Brief forbids LLM AQI; Open-Meteo gives raw concentrations |
| 008 | Indoor sources not quantified in v1 | Emission rates too uncertain to present as numbers |
| 009 | Zustand for state | Minimal API, selector-based re-renders, easy persistence with validation |
| 010 | System font stack | Zero font requests; better LCP; no `font-src` exceptions |
| 011 | `zod/mini` instead of the full Zod API | Tree-shakable (~4 KB vs ~45 KB in the bundle); same validation, functional `.check()` style |
| 012 | Fetch stubs instead of MSW in tests | One less dependency; `tests/helpers/fetch.ts` replays fixtures per URL |
| 013 | Plan is one pure function (`features/plan/buildPlan.ts`) | Every screen derives from the same `Plan`; unit-testable without React |
