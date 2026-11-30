# Tasks — phased build plan

Work top to bottom. Each phase ends with a **gate**; do not start the next phase until the
gate is green. Commit after each ticked item (Conventional Commits).


## Status (30 Nov 2026)

| Phase | State |
|---|---|
| 0 Scaffold | Done (deployed to https://breathbank.pages.dev) |
| 1 Live data + AQI | Done (remaining constant checks listed below) |
| 2 Dose, Home Air, ledger | Done |
| 3 Swaps | Done |
| 4 Gemini layer | Done; live eval run pending (needs your key) |
| 5 Quality hardening | `npm run check` green in CI; 22/22 E2E (Chromium + mobile); Lighthouse and Stryker runs pending |
| 4b Server-held key | Done (0.2.0); live on Pages with the Cloudflare secret; WAF rule and Google quota to set in the dashboards |
| 6 Submission | In progress: deployed, README links filled, demo video next |

---

## Phase 0 — Scaffold (½ day)

- [x] Vite + React 19 + TS; `tsconfig` per `docs/CODE_QUALITY.md §3`; path alias `@/`.
- [x] Tailwind v4 via `@tailwindcss/vite`; tokens from `docs/ACCESSIBILITY.md §2` in `src/styles/index.css`; system font stack.
- [x] ESLint config exactly as `docs/CODE_QUALITY.md §2`; Prettier; `.editorconfig`; `.nvmrc`.
- [x] Vitest (jsdom) + RTL + vitest-axe + coverage thresholds; fast-check.
- [x] Playwright (Chromium, Firefox, WebKit, Pixel 7) + `@axe-core/playwright`; webServer = `wrangler pages dev dist`.
- [x] jscpd, knip, size-limit (initial JS ≤ 120 KB gzip, CSS ≤ 15 KB).
- [x] `public/_headers` from `SECURITY.md §2`; `_redirects` (`/* /index.html 200`); manifest; `security.txt`.
- [x] `vite.config.ts`: `build.modulePreload.polyfill = false`, `esbuild.drop = ['console','debugger']` for build.
- [x] GitHub Actions `ci.yml` (check, e2e, gitleaks) + `codeql.yml` + Dependabot; Actions pinned by SHA.
- [x] No pre-commit hooks: CI runs the same checks (lint, format, gitleaks) on every push and PR.
- [x] `src/domain/shared/result.ts`, `time.ts`, `units.ts` with tests.
- [x] App shell: header, skip link, main, footer with data attribution; ErrorBoundary.
- [x] README skeleton, LICENSE, CONTRIBUTING.md, CHANGELOG.md.
- [x] First Cloudflare Pages deploy (build `npm run build`, output `dist`).

**Gate 0:** `npm run check` green; deployed shell passes securityheaders.com A+ and
Lighthouse a11y 100.

## Phase 1 — Live data + CPCB AQI (1 day)

- [ ] Verify the remaining **[verify in Phase 1]** items in `docs/MODELS.md` (P, k, air-exchange rates, building and transit factors); EFH rates and metro/bus CO₂ are verified.
- [x] `services/http.ts` (timeout, retry, abort, Result).
- [x] `services/openMeteo/*` with Zod schemas (DATA_SOURCES §1, §6).
- [x] Synthetic fixtures in the real response shape; `npm run fixtures:capture` script for real ones.
- [ ] Run `npm run fixtures:capture` on your machine (optional).
- [x] `domain/aqi/*` with full boundary tests and golden examples.
- [x] `features/location` (combobox, geolocation, quick-picks, India bounds).
- [x] `features/airHeader` + `features/dataSource` (source, timestamps, honesty note, stale banner).

**Gate 1:** pick any Indian city → live AQI header with source + timestamps; domain
coverage 100 % lines.

## Phase 2 — Household, dose, Home Air, ledger (1½ days)

- [x] `domain/household`, `domain/routine` (schema, gap filling, validation).
- [x] `domain/dose/*` (MODELS §3–§5) + property tests 3–4.
- [x] `domain/homeAir/*` (MODELS §6) + property tests 1–2.
- [x] `domain/impact/*` (MODELS §9).
- [x] `domain/ledger/buildLedger.ts`; `domain/verdicts/*`.
- [x] Stores with versioned, validated persistence.
- [x] `features/household`: member editor, day editor (blocks table), home editor, 8 sample households (TEST_SCENARIOS).
- [x] `features/ledger`: stacked bars + table toggle, totals, verdicts.
- [x] `features/homeLab` (lazy): inputs, line chart + table, sizing verdict, "Apply to my day".

**Gate 2:** S1–S7 load and show ledgers with live data; ledger recompute < 50 ms
(measured in a unit benchmark); axe clean.

## Phase 3 — Swaps (1 day)

- [x] Generators (MODELS §7), `evaluateSwap`, `rank`, `exclusivity`, `applySwaps` + property test 5.
- [x] `domain/templates/*` (why text, en + hi) — no AI needed.
- [x] `features/swaps`: ranked cards, switches, trade-off tags, "Also worth doing", live announcements.
- [x] `features/summary` (lazy): before/after, copy, Web Share, `.ics`, print CSS.

**Gate 3:** the app is complete **without AI**; e2e `parent`, `commuter`, `senior`,
`student`, `no-key`, `errors` pass.

## Phase 4 — Gemini layer (1 day)

- [x] `services/gemini/*` (lazy SDK, keyStore, redaction, model constants).
- [x] `ai/shared/*` (sanitize, numericGuard, cache, rateLimit).
- [x] `ai/explainSwaps/*` + merge into cards with per-card fallback.
- [x] `ai/parseRoutine/*` + `features/describeDay` (editable preview, unparsed list).
- [x] `features/settings` BYOK dialog, language, model, privacy note.
- [x] Injection test suite; `ai.spec.ts` e2e.
- [x] `npm run ai:eval` script written.
- [ ] Run `npm run ai:eval` with your key; record v1 results in `docs/PROMPT_LOG.md`.

**Gate 4:** S8 works end to end with a real key; with a broken key or 429 the app
degrades to templates without errors in the console.

## Phase 4b — Server-held Gemini key (0.2.0)

- [x] `server/*` (env, http, origin, rateLimit, gemini REST, model, handleTask) + `functions/api/gemini/{status,explain,routine}.ts`.
- [x] `ExplainContextSchema`; prompts and schemas built server-side only (no open relay).
- [x] `tsconfig.functions.json`, `wrangler.toml`, `.dev.vars.example`, `npm run dev:api`; ESLint zone src ↛ server/functions.
- [x] Client: `services/gemini/proxy.ts`, `AiAuth` + `makeCall`, `runTask(call)`, `useAiAuth`, status probe, Settings disclosure.
- [x] Tests: `tests/unit/server/*`, proxy + server-mode pipeline, component server mode, `serverAi.spec.ts` e2e.
- [x] Docs: SECURITY §3, ARCHITECTURE ADR 014/015, AI_DESIGN §2–3, README deploy steps.
- [x] Cloudflare: `GEMINI_API_KEY` secret (Production + Preview); Node version from `.nvmrc`.
- [ ] Cloudflare: WAF rate-limiting rule on `/api/*`.
- [ ] Google Cloud: API quota + budget alert for the key's project.

## Phase 5 — Quality hardening (1 day)

- [x] `security.spec.ts`: zero CSP/Trusted Types violations on prod build.
- [ ] `a11y.spec.ts` all screens × themes × viewports; manual checks logged (ACCESSIBILITY §6).
- [ ] Lighthouse CI budgets met (perf ≥ 95, a11y 100, BP 100, SEO ≥ 90).
- [ ] Stryker mutation score ≥ 85 % on `src/domain`.
- [x] `knip` clean; jscpd ≤ 1 %; no file > 200 lines; no function > 50 lines.
- [x] Review every exported domain function has JSDoc with units.

**Gate 5:** `npm run check:release` green except README submission tokens.

## Phase 6 — Submission (½ day)

- [ ] Run TEST_SCENARIOS S1–S8 on the deployed URL with live data; fix anything off.
- [ ] Record the demo video; upload (unlisted); add its link to the README.
- [x] README links: live app, repository, CI and CodeQL badges; CHANGELOG entry.
- [ ] Bump `version` for the submission release.
- [ ] `npm run check:release` fully green (placeholder scan included).
- [ ] Publish the LinkedIn post.
- [ ] **Submission 1.**

### Submission strategy (only the final attempt counts)

1. Submit only when every gate is green.
2. After the score arrives, compare per-parameter with the targets below; fix only the
   weakest parameter; re-run the full `check:release` + scenario smoke.
3. Use attempt 2 only if the fix is verified to not regress anything; keep attempt 3 in
   reserve. **Never submit a build that is worse on any parameter than the last one.**

| Parameter | Target |
|---|---|
| Code Quality | ≥ 97 |
| Security | 100 |
| Efficiency | 100 |
| Testing | 100 |
| Accessibility | 100 |
| Problem Statement Alignment | 100 |
