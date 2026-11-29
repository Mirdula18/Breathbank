import type { Result } from '@/domain/shared/result';
import { fetchJson, type HttpError } from '../http';
import { GeocodingResponseSchema } from './schemas';
import { GEOCODING_URL, withParams } from './urls';

export interface Place {
  readonly id: number;
  readonly name: string;
  readonly region: string;
  readonly latitude: number;
  readonly longitude: number;
}

const MIN_QUERY = 2;

/** Searches Indian places by name (Open-Meteo Geocoding, GeoNames data). */
export const searchPlaces = async (
  query: string,
  signal?: AbortSignal,
): Promise<Result<Place[], HttpError>> => {
  const name = query.trim().slice(0, 60);
  if (name.length < MIN_QUERY) return { ok: true, value: [] };
  const url = withParams(GEOCODING_URL, { name, count: 8, language: 'en', countryCode: 'IN' });
  const result = await fetchJson({
    url,
    schema: GeocodingResponseSchema,
    retries: 0,
    ...(signal ? { signal } : {}),
  });
  if (!result.ok) return result;
  const places = (result.value.results ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    region: r.admin1 ?? '',
    latitude: r.latitude,
    longitude: r.longitude,
  }));
  return { ok: true, value: places };
};
