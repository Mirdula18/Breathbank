# Code quality — how Breathbank targets 98+

## 1. Lessons from the previous submission (Code Quality 89/100)

A complexity lint run over the previous project found the likely causes. None were style
issues; all were **size and complexity**:

| Finding | Example | Breathbank rule |
|---|---|---|
| Very high cyclomatic complexity | AI call function: 30; profile mapper: 25; fetch helper: 14 | `complexity ≤ 8`, cognitive ≤ 10, pipelines of small functions |
| Long React components | search component 138 lines; timeline 94; settings 72 | `max-lines-per-function ≤ 50`; container/view split |
| Large files | fallback plan module 327 lines | `max-lines ≤ 200` |
| Many positional params | 5-parameter helpers | `max-params ≤ 3`, options objects |
| Two runtimes (SPA + server function + shared folder) | duplicated types and wiring | single runtime, no server code |
| Duplicate docs (`SECURITY.md` in two places), placeholder text in README | | one copy of each doc; release placeholder scan |

All of these are now **lint errors from the first commit**, so they cannot accumulate.

## 2. ESLint configuration (`eslint.config.js`)

```js
import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import sonarjs from 'eslint-plugin-sonarjs';
import importX from 'eslint-plugin-import-x';
import noUnsanitized from 'eslint-plugin-no-unsanitized';
import prettier from 'eslint-config-prettier/flat';
import globals from 'globals';

export default defineConfig([
  globalIgnores(['dist', 'coverage', 'playwright-report', 'test-results', '.wrangler']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked, sonarjs.configs.recommended],
    plugins: { 'import-x': importX, 'no-unsanitized': noUnsanitized },
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
    rules: {
      complexity: ['error', 8],
      'sonarjs/cognitive-complexity': ['error', 10],
      'max-lines-per-function': ['error', { max: 50, skipBlankLines: true, skipComments: true }],
      'max-lines': ['error', { max: 200, skipBlankLines: true, skipComments: true }],
      'max-params': ['error', 3],
      'max-depth': ['error', 3],
      'max-nested-callbacks': ['error', 3],
      'no-console': 'error',
      'no-restricted-syntax': ['error',
        { selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']", message: 'Render text only.' },
        { selector: "JSXAttribute[name.name='style']", message: 'No inline styles (strict CSP). Use classes.' }],
      'no-unsanitized/method': 'error',
      'no-unsanitized/property': 'error',
      '@typescript-eslint/explicit-module-boundary-types': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      'import-x/no-cycle': 'error',
      'import-x/no-default-export': 'error',
      'import-x/no-restricted-paths': ['error', { zones: [
        { target: './src/domain', from: ['./src/services', './src/ai', './src/features', './src/ui', './src/app', './src/stores'] },
        { target: './src/services', from: ['./src/ai', './src/features', './src/ui', './src/app', './src/stores'] },
        { target: './src/ai', from: ['./src/features', './src/ui', './src/app'] },
        { target: './src/ui', from: ['./src/features', './src/ai', './src/services', './src/stores'] },
        { target: './src', from: './tests' },
      ] }],
      'no-restricted-imports': ['error', { patterns: [{ group: ['msw', 'msw/*'], message: 'MSW is test-only.' }] }],
    },
  },
  {
    files: ['src/**/*.tsx', 'tests/**/*.tsx'],
    extends: [reactHooks.configs.flat['recommended-latest'], jsxA11y.flatConfigs.strict, reactRefresh.configs.vite],
    languageOptions: { globals: globals.browser },
  },
  { files: ['src/services/devLog.ts', 'scripts/**/*.ts'], rules: { 'no-console': 'off' } },
  { files: ['*.config.{ts,js}', 'vite.config.ts'], rules: { 'import-x/no-default-export': 'off' } },
  { files: ['tests/**/*'], rules: { 'max-lines-per-function': 'off', 'max-nested-callbacks': 'off',
      'sonarjs/no-duplicate-string': 'off' } },
  prettier,
]);
```
Run with `eslint . --max-warnings 0`.

## 3. TypeScript

`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`,
`noImplicitReturns`, `noFallthroughCasesInSwitch`, `noUnusedLocals`, `noUnusedParameters`,
`verbatimModuleSyntax`, `erasableSyntaxOnly`. Path alias `@/` → `src/`.

## 4. Duplication

`.jscpd.json`:
```json
{ "threshold": 1, "minLines": 6, "minTokens": 60, "path": ["src"],
  "ignore": ["**/*.test.*", "src/i18n/**"], "reporters": ["console"], "gitignore": true }
```

## 5. Patterns (with examples)

**Lookup instead of branching**
```ts
const GENERATORS: Record<SwapKind, SwapGenerator> = {
  time_shift: timeShift, departure_shift: departureShift, mode_shift: modeShift, /* … */
};
export const generateSwaps = (ctx: SwapContext): SwapCandidate[] =>
  Object.values(GENERATORS).flatMap((generate) => generate(ctx));
```

**Pipeline instead of one big async function**
```ts
export async function runExplainSwaps(input: ExplainInput): Promise<ExplainResult> {
  const context = buildContext(input);
  const cached = readCache(context);
  if (cached) return cached;
  const raw = await callModel(toRequest(context));
  return storeCache(context, guardOrFallback(context, raw));
}
```

**Container / view**
```tsx
export function SwapList(): JSX.Element {
  const vm = useSwapList();          // state, derived data, handlers
  return <SwapListView {...vm} />;   // pure rendering, < 50 lines
}
```

**Options object over positional params**
```ts
simulateHome({ outdoor, home, schedule }: SimulateHomeInput): HourlyValues
```

## 6. Repo hygiene checklist

- [ ] README, LICENSE (MIT), SECURITY.md, CONTRIBUTING.md, CHANGELOG.md at root — one copy each.
- [ ] `.editorconfig`, `.nvmrc`, `.prettierrc.json`, `.gitattributes`, `.gitignore`.
- [ ] `package.json`: real `version` (bump per submission), `description`, `engines`, `repository`.
- [ ] No unused exports (`knip` in CI), no unused dependencies.
- [ ] JSDoc on every exported domain function (one line, with units).
- [ ] Conventional commits; one CHANGELOG entry per submission attempt.
- [ ] Optional: Husky + lint-staged pre-commit (not installed by default; CI runs the same checks).
- [ ] `npm run check:release` greps for `TODO|FIXME|TBD|LINK HERE|\{\{` in `src/` and `README.md` and fails if found.
