import { describe, expect, it } from 'vitest';
import { CONC_UPPER, POLLUTANTS, type Pollutant } from '@/domain/aqi/constants';
import { hourlyIndex } from '@/domain/aqi/hourlyIndex';
import { nationalAqi, type PollutantSeries } from '@/domain/aqi/nationalAqi';
import { rollingMean } from '@/domain/aqi/rolling';
import { bandForAqi, bandRank, subIndex } from '@/domain/aqi/subIndex';

const AQI_UPPER = [50, 100, 200, 300, 400, 500];

describe('subIndex', () => {
  it.each(POLLUTANTS)('hits every band upper breakpoint exactly for %s', (pollutant: Pollutant) => {
    CONC_UPPER[pollutant].forEach((upper, band) => {
      expect(subIndex(pollutant, upper)).toBe(AQI_UPPER[band]);
    });
  });

  it('interpolates inside a band (PM2.5 75 µg/m³ → 150)', () => {
    expect(subIndex('pm25', 75)).toBe(150);
  });

  it('handles gap values between published bands (PM2.5 30.5)', () => {
    expect(subIndex('pm25', 30.5)).toBe(51);
  });

  it('caps above the top breakpoint at 500', () => {
    expect(subIndex('pm25', 900)).toBe(500);
  });

  it('treats negative values as zero', () => {
    expect(subIndex('pm10', -5)).toBe(0);
  });
});

describe('bands', () => {
  it.each([
    [0, 'good'],
    [50, 'good'],
    [51, 'satisfactory'],
    [150, 'moderate'],
    [250, 'poor'],
    [350, 'very_poor'],
    [450, 'severe'],
    [600, 'severe'],
  ] as const)('AQI %d is %s', (aqi, band) => {
    expect(bandForAqi(aqi)).toBe(band);
  });

  it('ranks bands by severity', () => {
    expect(bandRank('good')).toBe(0);
    expect(bandRank('severe')).toBe(5);
  });
});

describe('rollingMean', () => {
  const series = Array.from({ length: 30 }, (_, i) => i);
  it('averages the trailing window', () => {
    expect(rollingMean({ series, endIndex: 23, windowHours: 24 })).toBe(11.5);
  });
  it('needs 16 of 24 valid hours', () => {
    const sparse = series.map((v, i) => (i < 8 ? null : v));
    expect(rollingMean({ series: sparse, endIndex: 23, windowHours: 24 })).not.toBeNull();
    const tooSparse = series.map((v, i) => (i < 9 ? null : v));
    expect(rollingMean({ series: tooSparse, endIndex: 23, windowHours: 24 })).toBeNull();
  });
  it('needs 6 of 8 valid hours for 8-hour pollutants', () => {
    const s = [null, null, null, 1, 1, 1, 1, 1];
    expect(rollingMean({ series: s, endIndex: 7, windowHours: 8 })).toBeNull();
    expect(rollingMean({ series: s.slice(1).concat([1]), endIndex: 7, windowHours: 8 })).toBe(1);
  });
  it('uses the full window as the minimum for unknown window sizes', () => {
    expect(rollingMean({ series: [1, 2, null], endIndex: 2, windowHours: 3 })).toBeNull();
    expect(rollingMean({ series: [1, 2, 3], endIndex: 2, windowHours: 3 })).toBe(2);
  });
});

const constant = (values: Partial<Record<Pollutant, number | null>>): PollutantSeries => {
  const make = (v: number | null | undefined) => Array.from({ length: 24 }, () => v ?? null);
  return {
    pm25: make(values.pm25),
    pm10: make(values.pm10),
    no2: make(values.no2),
    so2: make(values.so2),
    o3: make(values.o3),
    co: make(values.co),
  };
};

describe('nationalAqi', () => {
  it('takes the worst sub-index and names the dominant pollutant', () => {
    const result = nationalAqi(constant({ pm25: 180, pm10: 300, no2: 60, co: 1500 }), 23);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.dominant).toBe('pm25');
    expect(result.value.aqi).toBe(subIndex('pm25', 180));
    expect(result.value.band).toBe('very_poor');
    expect(result.value.subIndices.co).toBe(subIndex('co', 1.5));
  });

  it('prefers PM2.5 on ties because it is listed first', () => {
    const result = nationalAqi(constant({ pm25: 30, pm10: 50, no2: 40 }), 23);
    expect(result.ok && result.value.dominant).toBe('pm25');
  });

  it('fails with fewer than three sub-indices', () => {
    expect(nationalAqi(constant({ pm25: 100, pm10: 100 }), 23)).toEqual({
      ok: false,
      error: 'insufficient-data',
    });
  });

  it('fails without PM2.5 or PM10', () => {
    expect(nationalAqi(constant({ no2: 50, so2: 50, o3: 50 }), 23).ok).toBe(false);
  });
});

describe('hourlyIndex', () => {
  it('maps hourly PM2.5 to an indicative index and band', () => {
    expect(hourlyIndex([15, null, 300])).toEqual([
      { index: 25, band: 'good' },
      null,
      { index: subIndex('pm25', 300), band: 'severe' },
    ]);
  });
});
