import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { fetchAirQuality, type AirQualityData } from '@/services/openMeteo/airQuality';
import { fetchWeather, type WeatherData } from '@/services/openMeteo/weather';
import type { SelectedPlace } from '@/stores/location';

export interface Forecast {
  readonly air: AirQualityData;
  readonly weather: WeatherData | null;
  readonly fetchedAt: number;
}

class ForecastError extends Error {
  readonly kind: string;
  constructor(kind: string) {
    super(`Forecast unavailable (${kind})`);
    this.kind = kind;
  }
}

const THIRTY_MIN = 30 * 60 * 1000;

const loadForecast = async (place: SelectedPlace, signal: AbortSignal): Promise<Forecast> => {
  const where = { latitude: place.latitude, longitude: place.longitude };
  const [air, weather] = await Promise.all([
    fetchAirQuality(where, signal),
    fetchWeather(where, signal),
  ]);
  if (!air.ok) throw new ForecastError(air.error.kind);
  return { air: air.value, weather: weather.ok ? weather.value : null, fetchedAt: Date.now() };
};

/** Live air quality + weather for a place, refreshed every 30 minutes while the page is open. */
export const useForecast = (place: SelectedPlace | null): UseQueryResult<Forecast> =>
  useQuery({
    queryKey: ['forecast', place?.latitude, place?.longitude],
    queryFn: ({ signal }) => {
      if (!place) throw new ForecastError('no-place');
      return loadForecast(place, signal);
    },
    enabled: place !== null,
    staleTime: THIRTY_MIN,
    refetchInterval: THIRTY_MIN,
    gcTime: 4 * THIRTY_MIN,
    retry: false,
  });
