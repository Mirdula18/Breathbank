# Data sources — Breathbank

Breathbank uses **one live data provider**, Open-Meteo, which is free for non-commercial
use, needs no API key and sends CORS headers. Nothing in `src/` contains AQI or pollutant
values; every value shown is fetched at runtime.

## 1. Endpoints

### 1.1 Air quality
```
GET https://air-quality-api.open-meteo.com/v1/air-quality
  ?latitude={lat}&longitude={lon}
  &hourly=pm2_5,pm10,nitrogen_dioxide,ozone,sulphur_dioxide,carbon_monoxide,us_aqi
  &current=pm2_5,pm10,us_aqi
  &past_days=1&forecast_days=2
  &timezone=Asia%2FKolkata
```
- `past_days=1` is required for CPCB 24-h rolling averages at the start of today.
- `us_aqi` is shown only as a secondary, clearly labelled reference.

### 1.2 Weather (context for explanations and stagnation note)
```
GET https://api.open-meteo.com/v1/forecast
  ?latitude={lat}&longitude={lon}
  &hourly=temperature_2m,relative_humidity_2m,wind_speed_10m,boundary_layer_height
  &past_days=1&forecast_days=2&timezone=Asia%2FKolkata
```
Stagnation note (heuristic, labelled as such): an hour is "still air" when
`boundary_layer_height < 300 m` and `wind_speed_10m < 5 km/h`. Used only in explanatory
text ("air is trapped near the ground until ~1 pm"), never in dose maths.

### 1.3 Geocoding
```
GET https://geocoding-api.open-meteo.com/v1/search?name={q}&count=8&language=en&countryCode=IN
```
Reverse geocoding is **not** used (no third-party origin). "Use my location" labels the
place as "Current location (lat, lon)" and offers the nearest quick-pick city by distance
as a convenience label only.

## 2. What the data is (honesty labels)

- Values come from the **CAMS global atmospheric composition forecast** (Copernicus),
  served via Open-Meteo. Over India this is a ~0.4° (~45 km) grid, updated about every
  12 h, natively 3-hourly and interpolated to hourly by Open-Meteo.
- It is a **model estimate**, not a monitoring-station reading. It smooths local hotspots
  and can differ from CPCB station AQI.

Required UI copy (keep exact meaning, i18n key `data.honesty`):
> Estimated from the CAMS atmospheric model (~45 km grid) via Open-Meteo. Official station
> AQI may differ — check CPCB for your nearest station.

The CPCB AQI shown is **computed in this app** from those concentrations using the CPCB
method (`docs/MODELS.md §2`) and is labelled "CPCB method, estimated".

## 3. Timestamps shown

| Label | Meaning |
|---|---|
| "Forecast for hh:00 IST" | the hourly slot of the value displayed |
| "Fetched hh:mm" | client time of the successful request |
| "Stale since hh:mm" | shown when data is > 90 min old or the last refresh failed |

## 4. Attribution and licence

Footer on every screen and in the summary card:
> Weather and air-quality data by [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0),
> based on Copernicus Atmosphere Monitoring Service information. Place names: GeoNames.

Open-Meteo free tier terms: non-commercial use, fair-use limits (well above this app's
usage: two forecast calls per location per 30 min). No uptime guarantee → graceful
degradation (`docs/ARCHITECTURE.md §6`).

## 5. Sources deliberately not used

| Source | Status | Why not |
|---|---|---|
| OpenAQ v3 | API key required | would need a backend or a second BYOK key |
| CPCB via data.gov.in | API key required | same |
| WAQI / aqicn | token required; redistribution limits | same, and US-EPA scale confuses next to CPCB |

## 6. Response validation

Every response is parsed with Zod (`services/openMeteo/schemas.ts`):
- `hourly.time` is an array of ISO strings; every requested variable is an array of
  `number | null` of equal length — otherwise the response is rejected.
- Values outside physical bounds (negative, PM2.5 > 2000 µg/m³) become `null` and are counted
  in a `qualityFlags` field shown in the "How we calculated this" panel.

## 7. Test fixtures

`tests/fixtures/` holds synthetic responses in the exact Open-Meteo shape (clearly named
`*.synthetic.json`) and a GeoNames record. `npm run fixtures:capture` records real responses
for Delhi, Mumbai and Guwahati. Fixtures are used only by Vitest fetch stubs and Playwright
route mocking. ESLint forbids importing `tests/` from `src/`.
