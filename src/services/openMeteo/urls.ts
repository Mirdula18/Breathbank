// Open-Meteo endpoints: https://open-meteo.com/en/docs
export const AIR_QUALITY_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality';
export const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
export const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
export const TIMEZONE = 'Asia/Kolkata';

export interface Coordinates {
  readonly latitude: number;
  readonly longitude: number;
}

/** Builds a URL with query parameters. */
export const withParams = (base: string, params: Record<string, string | number>): string => {
  const url = new URL(base);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, String(value));
  return url.toString();
};
