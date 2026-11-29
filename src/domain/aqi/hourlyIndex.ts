import type { Band } from './constants';
import { bandForAqi, subIndex } from './subIndex';

export interface HourlyIndex {
  readonly index: number;
  readonly band: Band;
}

/**
 * Indicative hourly index: CPCB PM2.5 breakpoints applied to hourly values.
 * Not the official AQI (which is a 24-h average); used for scheduling only.
 */
export const hourlyIndex = (pm25: readonly (number | null)[]): (HourlyIndex | null)[] =>
  pm25.map((value) => {
    if (value === null) return null;
    const index = subIndex('pm25', value);
    return { index, band: bandForAqi(index) };
  });
