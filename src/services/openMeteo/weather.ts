import type { Result } from '@/domain/shared/result';
import { fetchJson, type HttpError } from '../http';
import { WeatherResponseSchema } from './schemas';
import { FORECAST_URL, TIMEZONE, withParams, type Coordinates } from './urls';

export interface WeatherData {
  readonly times: readonly string[];
  readonly temperatureC: readonly (number | null)[];
  readonly humidityPct: readonly (number | null)[];
  readonly windKmh: readonly (number | null)[];
  readonly boundaryLayerM: readonly (number | null)[];
}

/** Live hourly weather context for a location. */
export const fetchWeather = async (
  where: Coordinates,
  signal?: AbortSignal,
): Promise<Result<WeatherData, HttpError>> => {
  const url = withParams(FORECAST_URL, {
    latitude: where.latitude,
    longitude: where.longitude,
    hourly: 'temperature_2m,relative_humidity_2m,wind_speed_10m,boundary_layer_height',
    past_days: 1,
    forecast_days: 2,
    timezone: TIMEZONE,
  });
  const result = await fetchJson({
    url,
    schema: WeatherResponseSchema,
    ...(signal ? { signal } : {}),
  });
  if (!result.ok) return result;
  const { hourly } = result.value;
  return {
    ok: true,
    value: {
      times: hourly.time,
      temperatureC: hourly.temperature_2m,
      humidityPct: hourly.relative_humidity_2m,
      windKmh: hourly.wind_speed_10m,
      boundaryLayerM: hourly.boundary_layer_height,
    },
  };
};
