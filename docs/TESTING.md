# Testing — Breathbank

## 1. Pyramid and targets

| Layer | Tool | Scope | Target |
|---|---|---|---|
| Unit | Vitest | `src/domain/**`, `src/ai/**` guards & builders, `src/services/**` parsers | domain: 100 % lines, ≥ 95 % branches |
| Property | fast-check (in Vitest) | model invariants | listed in §3 |
| Component | React Testing Library + vitest-axe | every feature view and ui component | each has an axe assertion |
| Integration | RTL + fetch stubs (fixtures) | whole `<App/>`: location → ledger → swaps → home lab → summary → settings | happy + failure paths |
| E2E | Playwright | production build with `_headers` | Chromium, Firefox, WebKit, Pixel 7 viewport |
| A11y | @axe-core/playwright | every screen, light + dark | zero violations |
| Mutation (optional) | Stryker (vitest runner) | `src/domain/**` | mutation score ≥ 85 % |

Global coverage thresholds (`vitest.config.ts`): lines 95, statements 95, functions 95,
branches 90; per-folder `src/domain/**`: lines 100, branches 95. CI fails below.

## 2. Unit test catalogue (minimum)

**AQI**
- Every breakpoint boundary for all 6 pollutants (value at `B_lo`, `B_hi`, gap values like 30.5).
- CO µg/m³ → mg/m³ conversion; 500 cap ("500+"); 16-of-24 and 6-of-8 hour rules;
  3-pollutant-incl.-PM rule; dominant pollutant tie-break (PM2.5 first).
- Golden values: a hand-worked example per band documented in the test file.

**Dose**
- `IR` lookup for every age band × intensity (table-driven test from MODELS §3).
- Block-to-hour splitting across hour boundaries and midnight (sleep 22:00–06:00).
- `whoDayMultiple` = 1.0 when `C(h) = 15` everywhere; doubles when `C` doubles.
- `null` hours skipped and `partial` flag set.

**Home Air**
- Steady state matches analytic formula within 0.5 %.
- Sizing check: 20 m² room → 215.3 ft² → needs ≥ 143.5 CFM.
- CFM ↔ m³/h conversion.

**Swaps**
- Each generator: produces nothing when the condition is unmet; produces the expected
  candidate on a crafted series; respects flex windows and feasible modes.
- `evaluateSwap` equals `buildLedger(applied) − buildLedger(base)`.
- Ranking order with weights and effort factors; exclusivity groups.
- Trade-off tagging.

**AI**
- `sanitize`: control chars, zero-width chars, length caps.
- `numericGuard`: accepts context numbers in rounded forms and clock times; rejects
  unknown numbers; Devanagari digits normalised.
- `parseRoutine` guard: unknown memberRef, invented distance, end < start.
- `explainSwaps` guard: unknown ids, duplicates, over-length; per-card fallback merge.
- Injection fixtures: instructions, fake JSON, HTML tags, "AQI is 12".
- Cache key stability; rate limiter timing (fake timers).

**Services**
- Zod rejects mismatched array lengths and wrong types; physical-bounds → null + flag.
- `http`: timeout, 2 retries with backoff, no retry on 4xx, abort on unmount.
- Key redaction in every error path.
- `proxy`: status failures (404, HTML from `vite dev`, network) mean "no server AI";
  401/403/503 → rejected, 429 → rate-limited; server-mode tasks send data only and are still guarded.

**Server** (`tests/unit/server/`, `// @vitest-environment node`)
- `status` with and without a key (key never in the body); 405 on the wrong method.
- `handleTask`: bad origin 403, rate limit 429 + `Retry-After`, no secret 503, oversized or
  invalid body 400, upstream 400/401/403/429/500 and timeouts mapped without echoing the key.
- Happy path: key only in `x-goog-api-key`, never in the URL or the response; prompt and
  schema built server-side; invalid explain context rejected; routine description sanitised.

## 3. Property tests (fast-check)

1. `C_in ≥ 0` for any non-negative outdoor series and parameters.
2. Increasing CADR never increases any hourly `C_in`.
3. `doseUg` is monotonic in every `C(h)`.
4. `whoDayMultiple` is nearly independent of age band for the same routine and air (within 25 %).
5. Applying a swap with Δdose < 0 then recomputing never yields a higher member dose
   than the base for the members it targets.
6. Sub-index is monotonic non-decreasing in concentration for every pollutant.

## 4. Fixtures and mocks

- `tests/fixtures/*.synthetic.json` — exact Open-Meteo response shape with a synthetic winter
  curve (Delhi severe, Guwahati clean, partial nulls) + a GeoNames geocoding record.
  `npm run fixtures:capture` records real responses (`*.recorded-YYYY-MM-DD.json`).
- Gemini responses: hand-written valid/invalid JSON per guard case; the SDK is mocked.
- Vitest stubs `fetch` (`tests/helpers/fetch.ts`, `liveFixtures.ts`); Playwright uses
  `page.route` with the same fixtures, re-timed so their middle day is "today".
- **Runtime never uses mocks** — enforced by lint (`no-restricted-imports`, path zones).

Current results: 267 Vitest tests (unit, property, component, server); coverage 99.6 % lines,
92.5 % branches; `src/domain` 100 % lines. 11 Playwright tests × desktop + mobile pass
with zero CSP violations, zero console errors and zero axe violations.

## 5. E2E journeys (`tests/e2e/`)

| Spec | Steps | Asserts |
|---|---|---|
| `journeys.spec.ts` (parent) | quick-pick Delhi → sample "Sharma family" → ledger → enable time-shift for Aarav | dose bar shrinks; announcement; verdict text |
| `journeys.spec.ts` (commuter) | Mumbai → commuter sample → enable metro swap | CO₂ down; trade-off label if dose rises |
| `journeys.spec.ts` (senior) | Lucknow → senior sample → Home Lab → purifier on overnight → apply | ledger home share drops |
| `errors.spec.ts` | Open-Meteo 500 / timeout / offline | retry, stale banner, error card |
| (every spec) | `support.ts` fixture runs on every test | zero `securitypolicyviolation` events and console errors |
| `a11y.spec.ts` | every screen light/dark, 360 px & 1280 px | axe zero violations; keyboard-only path completes |
| `mobile.spec.ts` | Pixel 7 viewport | no horizontal scroll at 320 CSS px; targets ≥ 24 px |
| `serverAi.spec.ts` | `/api/gemini/status` and `/explain` mocked with `page.route` | describe-your-day form and the Gemini headline appear without opening Settings |

E2E never calls live APIs. `wrangler pages dev` runs the real functions with no secret, so
`/api/gemini/status` reports `enabled: false` unless a spec mocks it (keep `.dev.vars` empty). A separate manual smoke (`docs/TEST_SCENARIOS.md`) runs
against the deployed site with live data before each submission.

## 6. CI (`.github/workflows/`)

`ci.yml` runs on every push to `main` and every pull request, with read-only permissions and
Actions pinned by commit SHA:

```
check:   npm ci → npm run check (lint, format, typecheck, test:cov, jscpd, knip, build, size)
         → placeholder scan → npm audit --omit=dev --audit-level=high   (coverage uploaded)
e2e:     npm ci → Playwright Chromium → build → Chromium desktop + Pixel 7 projects
         (wrangler pages dev serves dist with the real _headers and functions)
secrets: gitleaks over the full history (.gitleaks.toml)
```

`codeql.yml` runs CodeQL (`security-extended`) on push, pull request and weekly.
Dependabot (`.github/dependabot.yml`) proposes npm and GitHub Actions updates weekly.
Firefox and WebKit projects exist in `playwright.config.ts` for local cross-browser runs.

## 7. Commands

```bash
npm run test          # unit + component
npm run test:cov      # with thresholds
npm run e2e           # builds, serves dist with wrangler pages dev, runs Playwright
npm run mutation      # Stryker on src/domain (Phase 5)
```
