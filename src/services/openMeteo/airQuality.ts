import type { Pollutant } from '@/domain/aqi/constants';
import type { PollutantSeries } from '@/domain/aqi/nationalAqi';
import type { Result } from '@/domain/shared/result';
import { fetchJson, type HttpError } from '../http';
import { AirQualityResponseSchema, type AirQualityResponse } from './schemas';
import { AIR_QUALITY_URL, TIMEZONE, withParams, type Coordinates } from './urls';

export interface AirQualityData {
  readonly timezone: string;
  readonly times: readonly string[];
  readonly series: PollutantSeries;
  readonly usAqi: readonly (number | null)[];
  /** Values discarded as physically impossible. */
  readonly rejectedValues: number;
}

// Physical bounds in µg/m³ beyond which values are treated as errors (DATA_SOURCES §6).
const MAX_UGM3: Readonly<Record<Pollutant, number>> = {
  pm25: 2000,
  pm10: 4000,
  no2: 3000,
  so2: 5000,
  o3: 2000,
  co: 100_000,
};

const FIELDS: Readonly<Record<Pollutant, keyof AirQualityResponse['hourly']>> = {
  pm25: 'pm2_5',
  pm10: 'pm10',
  no2: 'nitrogen_dioxide',
  so2: 'sulphur_dioxide',
  o3: 'ozone',
  co: 'carbon_monoxide',
};

const bounded = (values: readonly (number | null)[], max: number): (number | null)[] =>
  values.map((v) => (v === null || v < 0 || v > max ? null : v));

/** Converts the API response to domain series, nulling impossible values. */
export const toAirQualityData = (response: AirQualityResponse): AirQualityData => {
  const entries = (Object.keys(FIELDS) as Pollutant[]).map((p) => {
    const raw = response.hourly[FIELDS[p]] as (number | null)[];
    return [p, raw, bounded(raw, MAX_UGM3[p])] as const;
  });
  const rejectedValues = entries.reduce(
    (sum, [, raw, clean]) => sum + clean.filter((v, i) => v === null && raw[i] !== null).length,
    0,
  );
  return {
    timezone: response.timezone,
    times: response.hourly.time,
    series: Object.fromEntries(
      entries.map(([p, , clean]) => [p, clean]),
    ) as unknown as PollutantSeries,
    usAqi: response.hourly.us_aqi,
    rejectedValues,
  };
};

/** Live hourly air quality (yesterday, today, tomorrow) for a location. */
export const fetchAirQuality = async (
  where: Coordinates,
  signal?: AbortSignal,
): Promise<Result<AirQualityData, HttpError>> => {
  const url = withParams(AIR_QUALITY_URL, {
    latitude: where.latitude,
    longitude: where.longitude,
    hourly: 'pm2_5,pm10,nitrogen_dioxide,ozone,sulphur_dioxide,carbon_monoxide,us_aqi',
    past_days: 1,
    forecast_days: 2,
    timezone: TIMEZONE,
  });
  const result = await fetchJson({
    url,
    schema: AirQualityResponseSchema,
    ...(signal ? { signal } : {}),
  });
  return result.ok ? { ok: true, value: toAirQualityData(result.value) } : result;
};
