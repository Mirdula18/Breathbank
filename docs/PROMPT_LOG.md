# Prompt log — Breathbank

Two kinds of prompts are logged here:

- **A. Build prompts**: what was asked of Claude Code, phase by phase (feeds the LinkedIn post).
- **B. Runtime prompts**: Gemini system instructions, versioned. Every change bumps
  `PROMPT_VERSION` in `src/ai/<task>/prompt.ts` (which also invalidates the AI cache).

## How to log a runtime prompt change

```
### explainSwaps v2 — YYYY-MM-DD
Change: <what changed in the instruction or schema>
Why: <observed failure, with a short example>
Eval: <n> live runs on scenarios S1–S8 → guard rejections before/after, notable outputs
```

Run the live eval with `npm run ai:eval` (reads your key from the `GEMINI_API_KEY`
environment variable in your shell, never from a file in the repo; writes a summary table
to stdout only).

---

## A. Build prompts

| Phase | Prompt to Claude Code (summary) | Result / follow-up |
|---|---|---|
| 0 | "Read CLAUDE.md and docs/TASKS.md. Do Phase 0 exactly; stop at the gate." | Scaffold with lint budgets as errors from the first commit |
| 1 | Data services + CPCB AQI with boundary tests | Removed defensive fallbacks that hid untestable branches (`at()` helper) |
| 2 | Dose, Home Air, ledger | Switched Euler to the exact exponential update after noticing instability at high CADR |
| 3 | Swap engine via ledger re-runs | Generators share `betterStart`/`moveSwap` to keep duplication at 0 % |
| 4 | Gemini BYOK layer with numeric guard | Moved the AI layer behind dynamic imports to keep initial JS under 120 KB |
| 5 | Quality hardening | `zod/mini` swap (−22 KB); E2E auto-fixture for API mocks; axe-clean on all screens |
| 6 | Submission | |

## B. Runtime prompts

### explainSwaps v1 — (date of Phase 4)
Initial version: see `docs/AI_DESIGN.md §7.1`.
Eval: _record on first run_.

### parseRoutine v1 — (date of Phase 4)
Initial version: see `docs/AI_DESIGN.md §7.2`.
Eval: _record on first run_.

### explainSwaps v2 and parseRoutine v2 — 2026-11-29
System instructions unchanged. The JSON Schema sent as `responseJsonSchema` no longer carries
`maxItems`/`minItems`/`maxLength`/`minLength`/`pattern` (`ai/shared/modelSchema.ts`).
Why: the first live run of "Describe your day" (`gemini-3.5-flash-lite`) failed with
400 "The specified schema produces a constraint that has too many states for serving",
caused by the 40-block array, string caps and the HH:MM regex. The model now gets structure,
required fields and enums; the Zod schemas still enforce every limit on the answer, so
nothing over-long or malformed reaches the UI. Live check: both tasks return 200 with valid JSON.

## C. What GenAI did vs what was built by hand

| Area | GenAI (Claude Code / Gemini) | Human decisions & review |
|---|---|---|
| Concept & formulas | Claude drafted docs | Chose dose ledger concept; verified every constant (MODELS §10) |
| Domain code | Claude Code wrote from MODELS.md | Reviewed against sources; boundary tests |
| UI | Claude Code | Accessibility review with screen reader |
| Runtime language | Gemini (parse + explain) | Guards, schemas, fallbacks designed by hand |
