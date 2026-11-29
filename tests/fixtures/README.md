# Test fixtures

Files named `*.synthetic.json` have the exact shape of Open-Meteo responses but **synthetic
values** (a typical winter smog curve for 28–30 Nov 2026). They are used only by tests.
`geocode-lucknow.json` mirrors a real GeoNames record.

To record real responses for your own runs, use `npm run fixtures:capture` (writes
`*.recorded-YYYY-MM-DD.json`). Runtime code never imports anything from this folder;
ESLint enforces that.
