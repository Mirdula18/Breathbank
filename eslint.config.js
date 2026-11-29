import js from '@eslint/js';
import prettier from 'eslint-config-prettier/flat';
import { createTypeScriptImportResolver } from 'eslint-import-resolver-typescript';
import { defineConfig, globalIgnores } from 'eslint/config';
import importX from 'eslint-plugin-import-x';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import noUnsanitized from 'eslint-plugin-no-unsanitized';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import sonarjs from 'eslint-plugin-sonarjs';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/** Layer rules from CLAUDE.md §4: a lower layer never imports a higher one. */
const LAYER_ZONES = [
  {
    target: './src/domain',
    from: ['./src/services', './src/ai', './src/features', './src/ui', './src/app', './src/stores'],
  },
  {
    target: './src/services',
    from: ['./src/ai', './src/features', './src/ui', './src/app', './src/stores'],
  },
  { target: './src/ai', from: ['./src/features', './src/ui', './src/app', './src/stores'] },
  {
    target: './src/ui',
    from: ['./src/features', './src/ai', './src/services', './src/stores', './src/app'],
  },
  { target: './src', from: './tests' },
  // Browser code never imports server code; server code never imports UI or state.
  { target: './src', from: ['./functions', './server'] },
  {
    target: ['./server', './functions'],
    from: ['./src/features', './src/ui', './src/app', './src/stores', './tests'],
  },
];

export default defineConfig([
  globalIgnores([
    'dist',
    'coverage',
    'playwright-report',
    'test-results',
    'reports',
    '.stryker-tmp',
    '.wrangler',
    'stryker.config.mjs',
  ]),

  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
      sonarjs.configs.recommended,
    ],
    plugins: { 'import-x': importX, 'no-unsanitized': noUnsanitized },
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    settings: {
      'import-x/resolver-next': [createTypeScriptImportResolver({ alwaysTryTypes: true })],
    },
    rules: {
      complexity: ['error', 8],
      'sonarjs/cognitive-complexity': ['error', 10],
      'max-lines-per-function': ['error', { max: 50, skipBlankLines: true, skipComments: true }],
      'max-lines': ['error', { max: 200, skipBlankLines: true, skipComments: true }],
      'max-params': ['error', 3],
      'max-depth': ['error', 3],
      'max-nested-callbacks': ['error', 3],
      'no-console': 'error',
      'no-restricted-syntax': [
        'error',
        {
          selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
          message: 'Render text only (CLAUDE.md rule 4).',
        },
        {
          selector: "JSXAttribute[name.name='style']",
          message: 'No inline styles: the CSP has no unsafe-inline. Use classes.',
        },
      ],
      'no-unsanitized/method': 'error',
      'no-unsanitized/property': 'error',
      '@typescript-eslint/explicit-module-boundary-types': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      'import-x/no-cycle': 'error',
      'import-x/no-default-export': 'error',
      'import-x/no-restricted-paths': ['error', { zones: LAYER_ZONES }],
      'no-restricted-imports': [
        'error',
        { patterns: [{ group: ['msw', 'msw/*'], message: 'MSW is test-only.' }] },
      ],
    },
  },

  {
    files: ['src/**/*.tsx', 'tests/**/*.tsx'],
    extends: [
      reactHooks.configs.flat['recommended-latest'],
      jsxA11y.flatConfigs.strict,
      reactRefresh.configs.vite,
    ],
    languageOptions: { globals: globals.browser },
  },

  {
    files: ['scripts/**/*.ts'],
    languageOptions: { globals: globals.node },
    rules: { 'no-console': 'off' },
  },

  {
    files: ['*.config.{ts,js}', 'vite.config.ts', 'vitest.config.ts', 'knip.config.ts'],
    rules: { 'import-x/no-default-export': 'off' },
  },

  {
    files: ['tests/**/*'],
    rules: {
      'no-restricted-imports': 'off',
      'max-lines-per-function': 'off',
      'max-nested-callbacks': 'off',
      'max-lines': 'off',
      'sonarjs/no-duplicate-string': 'off',
      'sonarjs/no-hardcoded-ip': 'off',
      '@typescript-eslint/no-non-null-assertion': 'off',
    },
  },

  {
    // fast-check's fc.assert is the assertion in property tests.
    files: ['tests/property/**/*'],
    rules: { 'sonarjs/assertions-in-tests': 'off' },
  },

  {
    // The E2E harness surfaces CSP violations through the console on purpose.
    files: ['tests/e2e/support.ts'],
    rules: { 'no-console': 'off' },
  },

  {
    files: ['**/*.js'],
    extends: [js.configs.recommended],
    languageOptions: { globals: globals.node },
  },

  prettier,
]);
