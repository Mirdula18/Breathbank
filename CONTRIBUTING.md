# Contributing

1. Read [`CLAUDE.md`](CLAUDE.md) — it defines the rules for humans and AI agents alike.
2. Use Node from `.nvmrc`; install with `npm ci`.
3. Branch from `main`: `feat/<area>-<short-name>` or `fix/<area>-<short-name>`.
4. Commit with Conventional Commits (`feat(swaps): add carpool generator`).
5. Before opening a PR: `npm run check` must pass with zero warnings, and `npm run e2e`
   for UI changes.
6. Any change to formulas or constants updates `docs/MODELS.md` (with source) in the same PR.
7. Any change to a Gemini prompt bumps `PROMPT_VERSION` and adds an entry to
   `docs/PROMPT_LOG.md`.
8. New dependencies need an entry in `docs/ARCHITECTURE.md §8 Decisions`.

Security issues: see [`SECURITY.md`](SECURITY.md) — please do not open public issues.
