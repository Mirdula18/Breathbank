import { at } from '../shared/arrays';
import { err, ok, type Result } from '../shared/result';
import { UG_PER_MG } from '../shared/units';
import {
  AVERAGING_HOURS,
  MIN_SUB_INDICES,
  POLLUTANTS,
  type Band,
  type Pollutant,
} from './constants';
import { rollingMean } from './rolling';
import { bandForAqi, subIndex } from './subIndex';

export type PollutantSeries = Readonly<Record<Pollutant, readonly (number | null)[]>>;

export interface NationalAqi {
  readonly aqi: number;
  readonly band: Band;
  readonly dominant: Pollutant;
  readonly subIndices: Partial<Record<Pollutant, number>>;
}

const toCpcbUnits = (pollutant: Pollutant, value: number): number =>
  pollutant === 'co' ? value / UG_PER_MG : value;

const subIndicesAt = (
  series: PollutantSeries,
  index: number,
): Partial<Record<Pollutant, number>> => {
  const result: Partial<Record<Pollutant, number>> = {};
  for (const pollutant of POLLUTANTS) {
    const mean = rollingMean({
      series: series[pollutant],
      endIndex: index,
      windowHours: AVERAGING_HOURS[pollutant],
    });
    if (mean !== null) result[pollutant] = subIndex(pollutant, toCpcbUnits(pollutant, mean));
  }
  return result;
};

/**
 * CPCB National AQI at a given hour index from hourly concentrations (µg/m³).
 * Fails with 'insufficient-data' when fewer than 3 sub-indices exist or none is PM.
 */
export const nationalAqi = (
  series: PollutantSeries,
  index: number,
): Result<NationalAqi, 'insufficient-data'> => {
  const subIndices = subIndicesAt(series, index);
  const entries = POLLUTANTS.flatMap((p) =>
    subIndices[p] === undefined ? [] : [[p, subIndices[p]] as const],
  );
  const hasPm = subIndices.pm25 !== undefined || subIndices.pm10 !== undefined;
  if (entries.length < MIN_SUB_INDICES || !hasPm) return err('insufficient-data');
  const [dominant, aqi] = entries.reduce(
    (best, entry) => (entry[1] > best[1] ? entry : best),
    at(entries, 0),
  );
  return ok({ aqi, band: bandForAqi(aqi), dominant, subIndices });
};
