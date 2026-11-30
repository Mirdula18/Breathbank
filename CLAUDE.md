# CLAUDE.md — Breathbank operating manual

Read this file fully before every task. It overrides any habit or default you have.

## 1. What we are building

**Breathbank** ("Spend your air wisely") is a frontend-only web app for Prompt Wars Virtual
Challenge 6 (Urban Air Quality Assistant, India). It keeps a **ledger of the PM2.5 dose each
household member inhales today**, computed from the **live** hourly forecast, and offers
**swaps** (time shifts, commute changes, window/purifier schedules) that each show
*dose saved* and *CO₂ saved*. A **Home Air Lab** simulates indoor PM2.5 hour by hour.
Gemini only (a) turns a plain-language description of the day into a structured routine
for the user to confirm and (b) explains swaps using numbers the code already computed.

Product spec: `docs/PRD.md`. Formulas: `docs/MODELS.md`. Architecture: `docs/ARCHITECTURE.md`.

## 2. Non-negotiable rules

1. **Live data only.** Air quality, weather and geocoding come from Open-Meteo at runtime.
   No static AQI datasets in `src/`. Fixtures and fetch stubs exist only under `tests/`.
2. **Gemini never produces AQI, concentrations, doses or CO₂.** Code computes every number.
   AI output is schema-validated and passes the numeric guard (`docs/AI_DESIGN.md §5`).
3. **No secrets in the repo, ever.** The site's Gemini key is the Cloudflare secret
   `GEMINI_API_KEY`, read only in Pages Functions, never sent to the browser or logged. A user's
   own key (optional BYOK override) is held in memory by default, `sessionStorage` only on
   opt-in, never `localStorage`, never logged.
4. **Render text only.** No `dangerouslySetInnerHTML`, no Markdown/HTML rendering of AI text,
   no inline `style` attributes (CSP has no `'unsafe-inline'`).
5. **Every number on screen is traceable**: source name + model/fetch timestamps visible;
   modelled values labelled as estimates.
6. **Fresh codebase.** Do not copy code or structure from earlier projects.
7. **Quality budgets are errors, not warnings** (§5). Never add `eslint-disable`,
   `@ts-ignore`, `@ts-expect-error` or `any`. If a rule blocks you, refactor.
8. **No placeholders** (`TODO`, `FIXME`, `TBD`, `{{…}}`, "coming soon") in committed code.
   Submission tokens in README are replaced in Phase 6 and gated by `npm run check:release`.
9. Commit messages and PR descriptions must NOT contain 'Co-Authored-By' trailers,
   'Generated with Claude Code', or any other AI attribution. Write plain Conventional
   Commit messages only.

## 3. Stack

Vite 8 · React 19 · TypeScript 6 (strict) · Tailwind CSS v4 (CSS file only) · TanStack Query ·
Zustand · Zod (`zod/mini`, tree-shakable) · `@google/genai` (lazy-loaded) · Vitest · React Testing
Library · fast-check · Playwright · axe-core · Cloudflare Pages (static, `public/_headers`).
Tests stub `fetch` with fixtures (`tests/helpers`); there is no MSW.

No UI kit, no chart library, no icon library, no web fonts (system font stack).
Charts are hand-written SVG components. Dialogs use the native `<dialog>` element.

## 4. Layers and dependency rules (enforced by ESLint `import-x/no-restricted-paths`)

```
src/domain    pure TS: no React, no fetch, no Date.now(), no browser APIs
src/services  fetch + Zod parsing for Open-Meteo and Gemini transport; imports domain types only
src/ai        prompt builders, schemas, guards, orchestration; imports domain + services
src/features  React UI per feature (hooks + views); imports any layer below
src/ui        dumb shared components; imports nothing from features/ai/services
src/app       shell, providers, error boundary, routing
server/       Pages Functions helpers (origin, rate limit, Gemini REST); may import src/ai prompts,
              schemas, sanitize, limits, models and domain types only — never UI or stores
functions/    Pages Functions routes (/api/gemini/*); thin wrappers over server/
```

A lower layer never imports a higher one, and `src/` never imports `server/` or `functions/`. `domain` must stay 100 % deterministic: time is
passed in as an argument (`now: Date`), never read.

## 5. Code-quality budgets (ESLint errors — see docs/CODE_QUALITY.md)

| Rule | Limit |
|---|---|
| `complexity` (cyclomatic) | ≤ 8 per function |
| `sonarjs/cognitive-complexity` | ≤ 10 |
| `max-lines-per-function` | ≤ 50 (skip blanks/comments) |
| `max-lines` | ≤ 200 per file |
| `max-params` | ≤ 3 (use an options object) |
| `max-depth` | ≤ 3 |
| `max-nested-callbacks` | ≤ 3 |
| Duplication (jscpd) | ≤ 1 % |
| `@typescript-eslint/explicit-module-boundary-types` | on |

Patterns that keep you under budget:
- **Lookup tables over `switch`/`if` chains** (`Record<Kind, Handler>`).
- **Container/view split**: `useXyz()` hook holds state and effects; `XyzView` renders props.
- **One component per file**; a view over 50 lines → extract sub-components.
- **Pipelines of small pure functions** for anything multi-step (AI pipeline, ledger build).
- **`Result<T, E>`** (`src/domain/shared/result.ts`) for expected failures; throw only for bugs.

## 6. Conventions

- File names: `camelCase.ts` for modules, `PascalCase.tsx` for components.
- Exported functions: explicit return types and a one-line JSDoc stating units.
- Units in names: `pm25Ugm3`, `doseUg`, `durationMin`, `co2Kg`, `cadrM3h`, `areaM2`.
- All domain constants live in `constants.ts` files with a `// Source:` comment
  naming the external source (agency, publication, year); details stay in `docs/MODELS.md`.
- Times: ISO strings from the API in `Asia/Kolkata`; domain works in local hour indices 0–23.
- UI strings live in `src/i18n/en.ts` (typed catalog); no hard-coded copy in components.
- Conventional Commits: `feat(dose): …`, `test(aqi): …`, `docs: …`. One phase task per commit.

## 7. Commands

```bash
npm run dev            # Vite dev server
npm run build          # tsc -b && vite build
npm run preview:prod   # wrangler pages dev dist (applies public/_headers)
npm run lint           # eslint . (zero warnings allowed: --max-warnings 0)
npm run typecheck
npm run test           # vitest run
npm run test:cov       # with coverage thresholds
npm run e2e            # playwright (builds first)
npm run dup            # jscpd duplication check
npm run knip           # unused files, exports, dependencies
npm run size           # size-limit bundle budgets
npm run mutation       # Stryker on src/domain (Phase 5)
npm run fixtures:capture  # record real Open-Meteo responses into tests/fixtures (manual)
npm run ai:eval        # live Gemini eval over sample households (needs GEMINI_API_KEY in shell env)
npm run check          # lint + format:check + typecheck + test:cov + dup + knip + build + size
npm run check:release  # check + e2e + placeholder scan (Phase 6 gate)
```

## 8. Definition of done (every task)

- [ ] `npm run check` passes with zero warnings.
- [ ] New domain code has unit tests (boundaries + at least one property test where it fits).
- [ ] New UI has an RTL test including an axe assertion.
- [ ] No new dependency without a line in `docs/ARCHITECTURE.md §8 Decisions`.
- [ ] Docs updated if behaviour, formulas, prompts or security posture changed
      (`docs/PROMPT_LOG.md` for every prompt change).
- [ ] `docs/TASKS.md` box ticked.

## 9. Current phase

Phases 0–5 are implemented (see `docs/TASKS.md`). Next: deploy to Cloudflare Pages, run the
live-data scenario smoke test, record the demo, then Phase 6 (submission).

## 10. Docs map

`docs/` is kept locally and is gitignored (not published). Code comments and the README must
stand on their own: cite external sources directly, never a path inside `docs/`.

| File | Use it when |
|---|---|
| `docs/PRD.md` | deciding *what* a feature does and its acceptance criteria |
| `docs/ARCHITECTURE.md` | placing code, data flow, state, caching, errors, decisions |
| `docs/DATA_SOURCES.md` | calling Open-Meteo, attribution, honesty labels |
| `docs/MODELS.md` | AQI, dose, home-air, swaps, emission factors — exact formulas & constants |
| `docs/AI_DESIGN.md` | anything touching Gemini |
| `docs/PROMPT_LOG.md` | after any prompt change |
| `docs/CODE_QUALITY.md` | lint config, budgets, refactoring patterns |
| `SECURITY.md` | headers, key handling, validation, threat model |
| `docs/TESTING.md` | test strategy, fixtures, coverage, CI |
| `docs/ACCESSIBILITY.md` | UI work of any kind |
| `docs/TEST_SCENARIOS.md` | sample households for evaluators and e2e |
| `docs/TASKS.md` | what to do next |
