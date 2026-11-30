// Records real Open-Meteo responses into tests/fixtures for local test runs (DATA_SOURCES §7).
// Usage: npm run fixtures:capture   (needs internet access; writes *.recorded-YYYY-MM-DD.json)
import { writeFileSync } from 'node:fs';

const CITIES = [
  { name: 'delhi', latitude: 28.61, longitude: 77.21 },
  { name: 'mumbai', latitude: 19.08, longitude: 72.88 },
  { name: 'guwahati', latitude: 26.14, longitude: 91.74 },
];

const AQ = 'pm2_5,pm10,nitrogen_dioxide,ozone,sulphur_dioxide,carbon_monoxide,us_aqi';
const WEATHER = 'temperature_2m,relative_humidity_2m,wind_speed_10m,boundary_layer_height';
const today = new Date().toISOString().slice(0, 10);

const get = async (url: string): Promise<unknown> => {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} → HTTP ${String(response.status)}`);
  return response.json();
};

for (const city of CITIES) {
  const where = `latitude=${String(city.latitude)}&longitude=${String(city.longitude)}&past_days=1&forecast_days=2&timezone=Asia%2FKolkata`;
  const aq = await get(
    `https://air-quality-api.open-meteo.com/v1/air-quality?${where}&hourly=${AQ}`,
  );
  const weather = await get(`https://api.open-meteo.com/v1/forecast?${where}&hourly=${WEATHER}`);
  writeFileSync(`tests/fixtures/aq-${city.name}.recorded-${today}.json`, JSON.stringify(aq));
  writeFileSync(
    `tests/fixtures/weather-${city.name}.recorded-${today}.json`,
    JSON.stringify(weather),
  );
  console.log(`Recorded ${city.name}`);
}
