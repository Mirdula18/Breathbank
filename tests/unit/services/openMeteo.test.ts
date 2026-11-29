import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchAirQuality, toAirQualityData } from '@/services/openMeteo/airQuality';
import { searchPlaces } from '@/services/openMeteo/geocoding';
import { AirQualityResponseSchema } from '@/services/openMeteo/schemas';
import { fetchWeather } from '@/services/openMeteo/weather';
import aq from '../../fixtures/aq-delhi-winter.synthetic.json';
import geo from '../../fixtures/geocode-lucknow.json';
import weather from '../../fixtures/weather-delhi.synthetic.json';
import { calledUrl, jsonResponse, stubFetch } from '../../helpers/fetch';

afterEach(() => {
  vi.unstubAllGlobals();
});

const where = { latitude: 28.61, longitude: 77.21 };

describe('air quality', () => {
  it('requests the documented parameters and maps the series', async () => {
    const fetchFn = stubFetch(() => jsonResponse(aq));
    const result = await fetchAirQuality(where);
    const url = calledUrl(fetchFn);
    expect(url.host).toBe('air-quality-api.open-meteo.com');
    expect(url.searchParams.get('past_days')).toBe('1');
    expect(url.searchParams.get('timezone')).toBe('Asia/Kolkata');
    expect(result.ok && result.value.series.pm25[24]).toBe(180);
    expect(result.ok && result.value.times).toHaveLength(72);
  });

  it('nulls physically impossible values and counts them', () => {
    const parsed = AirQualityResponseSchema.parse(aq);
    const bad = {
      ...parsed,
      hourly: { ...parsed.hourly, pm2_5: [5000, -3, ...parsed.hourly.pm2_5.slice(2)] },
    };
    const data = toAirQualityData(bad);
    expect(data.series.pm25.slice(0, 2)).toEqual([null, null]);
    expect(data.rejectedValues).toBe(2);
  });

  it('rejects responses whose arrays differ in length', () => {
    const broken = { ...aq, hourly: { ...aq.hourly, pm10: aq.hourly.pm10.slice(1) } };
    expect(AirQualityResponseSchema.safeParse(broken).success).toBe(false);
  });

  it('passes errors through', async () => {
    stubFetch(() => jsonResponse({}, 400));
    expect(await fetchAirQuality(where, new AbortController().signal)).toEqual({
      ok: false,
      error: { kind: 'http', status: 400 },
    });
  });
});

describe('weather', () => {
  it('maps hourly weather', async () => {
    stubFetch(() => jsonResponse(weather));
    const result = await fetchWeather(where, new AbortController().signal);
    expect(result.ok && result.value.boundaryLayerM[0]).toBe(150);
  });
  it('passes errors through', async () => {
    stubFetch(() => jsonResponse({}, 404));
    expect((await fetchWeather(where)).ok).toBe(false);
  });
});

describe('geocoding', () => {
  it('searches Indian places only', async () => {
    const fetchFn = stubFetch(() => jsonResponse(geo));
    const result = await searchPlaces('Luck', new AbortController().signal);
    expect(calledUrl(fetchFn).searchParams.get('countryCode')).toBe('IN');
    expect(result).toEqual({
      ok: true,
      value: [
        {
          id: 1264733,
          name: 'Lucknow',
          region: 'Uttar Pradesh',
          latitude: 26.83928,
          longitude: 80.92313,
        },
      ],
    });
  });
  it('skips short queries and handles empty or failed results', async () => {
    const fetchFn = stubFetch(() => jsonResponse({}));
    expect(await searchPlaces(' a ')).toEqual({ ok: true, value: [] });
    expect(fetchFn).not.toHaveBeenCalled();
    expect(await searchPlaces('Nowhere')).toEqual({ ok: true, value: [] });
    stubFetch(() => jsonResponse({ results: [{ id: 1, name: 'X', latitude: 1, longitude: 2 }] }));
    expect(await searchPlaces('Xyz')).toEqual({
      ok: true,
      value: [{ id: 1, name: 'X', region: '', latitude: 1, longitude: 2 }],
    });
    stubFetch(() => jsonResponse({}, 500));
    expect((await searchPlaces('Xyz')).ok).toBe(false);
  });
});
