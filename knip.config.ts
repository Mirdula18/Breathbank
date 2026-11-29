import type { KnipConfig } from 'knip';

const config: KnipConfig = {
  entry: ['scripts/*.ts', 'tests/**/*.{ts,tsx}'],
  project: ['src/**/*.{ts,tsx}', 'scripts/**/*.ts', 'tests/**/*.{ts,tsx}'],
  ignoreDependencies: ['tailwindcss'],
};

export default config;
