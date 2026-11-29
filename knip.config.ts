import type { KnipConfig } from 'knip';

const config: KnipConfig = {
  entry: ['scripts/*.ts', 'tests/**/*.{ts,tsx}', 'functions/**/*.ts'],
  project: [
    'src/**/*.{ts,tsx}',
    'scripts/**/*.ts',
    'tests/**/*.{ts,tsx}',
    'functions/**/*.ts',
    'server/**/*.ts',
  ],
  ignoreDependencies: ['tailwindcss'],
};

export default config;
