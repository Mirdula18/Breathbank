// Stryker mutation testing for the pure domain layer (docs/TESTING.md §1).
const config = {
  testRunner: 'vitest',
  mutate: ['src/domain/**/*.ts'],
  reporters: ['clear-text', 'progress', 'html'],
  thresholds: { high: 90, low: 85, break: 85 },
  vitest: { configFile: 'vitest.config.ts' },
};
export default config;
