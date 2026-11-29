import { MIN_VALID_HOURS } from './constants';

interface RollingInput {
  readonly series: readonly (number | null)[];
  readonly endIndex: number;
  readonly windowHours: number;
}

/** Mean of the window ending at endIndex (inclusive), or null if too few valid hours. */
export const rollingMean = ({ series, endIndex, windowHours }: RollingInput): number | null => {
  const start = Math.max(0, endIndex - windowHours + 1);
  const window = series.slice(start, endIndex + 1).filter((v): v is number => v !== null);
  const minValid = MIN_VALID_HOURS[windowHours] ?? windowHours;
  if (window.length < minValid) return null;
  return window.reduce((sum, v) => sum + v, 0) / window.length;
};
