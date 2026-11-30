// Source: CPCB National Air Quality Index (2014) breakpoints and averaging rules.

export const POLLUTANTS = ['pm25', 'pm10', 'no2', 'so2', 'o3', 'co'] as const;
export type Pollutant = (typeof POLLUTANTS)[number];

export const BANDS = ['good', 'satisfactory', 'moderate', 'poor', 'very_poor', 'severe'] as const;
export type Band = (typeof BANDS)[number];

/** Upper AQI value of each band, in band order. */
export const AQI_UPPER: readonly number[] = [50, 100, 200, 300, 400, 500];

/** Upper concentration of each band (µg/m³; CO in mg/m³), in band order. */
export const CONC_UPPER: Readonly<Record<Pollutant, readonly number[]>> = {
  pm25: [30, 60, 90, 120, 250, 380],
  pm10: [50, 100, 250, 350, 430, 510],
  no2: [40, 80, 180, 280, 400, 520],
  so2: [40, 80, 380, 800, 1600, 2620],
  o3: [50, 100, 168, 208, 748, 1000],
  co: [1, 2, 10, 17, 34, 50],
};

/** Averaging window in hours per pollutant. */
export const AVERAGING_HOURS: Readonly<Record<Pollutant, number>> = {
  pm25: 24,
  pm10: 24,
  no2: 24,
  so2: 24,
  o3: 8,
  co: 8,
};

/** Minimum valid hours in each averaging window. */
export const MIN_VALID_HOURS: Readonly<Record<number, number>> = { 24: 16, 8: 6 };

/** Overall AQI needs this many sub-indices, including PM2.5 or PM10. */
export const MIN_SUB_INDICES = 3;

/** Highest reportable AQI. */
export const AQI_CAP = 500;
