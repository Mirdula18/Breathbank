# Contributing

1. Read [`CLAUDE.md`](CLAUDE.md) — it defines the rules for humans and AI agents alike.
2. Use Node from `.nvmrc`; install with `npm ci`.
3. Branch from `main`: `feat/<area>-<short-name>` or `fix/<area>-<short-name>`.
4. Commit with Conventional Commits (`feat(swaps): add carpool generator`).
5. Before opening a PR: `npm run check` must pass with zero warnings, and `npm run e2e`
   for UI changes.
6. Any change to formulas or constants keeps the `// Source:` comment next to the constant.
7. Any change to a Gemini prompt bumps `PROMPT_VERSION` and adds a CHANGELOG entry.
8. New dependencies need a reason in the PR description and a CHANGELOG entry.

Security issues: see [`SECURITY.md`](SECURITY.md) — please do not open public issues.
