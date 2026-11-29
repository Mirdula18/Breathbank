import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    include: [
      'tests/unit/**/*.test.{ts,tsx}',
      'tests/property/**/*.test.ts',
      'tests/component/**/*.test.tsx',
      'tests/unit/**/*.test.tsx',
    ],
    restoreMocks: true,
    // Component tests render the whole app and load lazy chunks; give slow CI machines room.
    testTimeout: 30_000,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}', 'server/**/*.ts', 'functions/**/*.ts'],
      exclude: ['src/main.tsx', 'src/**/*.d.ts', 'src/i18n/**'],
      reporter: ['text-summary', 'html', 'json-summary'],
      thresholds: {
        lines: 95,
        statements: 95,
        functions: 95,
        branches: 90,
        'src/domain/**': { lines: 100, statements: 100, functions: 100, branches: 95 },
      },
    },
  },
});
