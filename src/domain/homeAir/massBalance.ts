import type { Home } from '../household/types';
import { at } from '../shared/arrays';
import { AIR_EXCHANGE_PER_H, DEPOSITION_PER_H, PENETRATION, STEPS_PER_HOUR } from './constants';

interface HourParams {
  readonly outdoor: number;
  readonly exchange: number;
  readonly cleanRate: number;
}

const lossRate = (p: HourParams): number => p.exchange + DEPOSITION_PER_H + p.cleanRate;

/** Indoor concentration that a constant outdoor level would settle to. */
export const steadyState = (p: HourParams): number =>
  (PENETRATION * p.exchange * p.outdoor) / lossRate(p);

/**
 * Integrates one hour with the exact exponential solution on 10-minute steps
 * (stable for any loss rate). Returns the end concentration and the hour mean.
 */
export const stepHour = (start: number, p: HourParams): { end: number; mean: number } => {
  const target = steadyState(p);
  const decay = Math.exp(-lossRate(p) / STEPS_PER_HOUR);
  let c = start;
  let sum = 0;
  for (let i = 0; i < STEPS_PER_HOUR; i += 1) {
    c = target + (c - target) * decay;
    sum += c;
  }
  return { end: c, mean: sum / STEPS_PER_HOUR };
};

const paramsFor = (home: Home, hour: number, outdoor: number): HourParams => {
  const volume = home.areaM2 * home.ceilingM;
  const purifier = at(home.purifierOn, hour) ? home.purifierCadrM3h : 0;
  return {
    outdoor,
    exchange: AIR_EXCHANGE_PER_H[at(home.windows, hour)],
    cleanRate: purifier / volume,
  };
};

/**
 * Hourly indoor PM2.5 (µg/m³) from a single-zone mass balance (MODELS §6).
 * Hours with unknown outdoor values return null and leave the indoor level unchanged.
 */
export const simulateHome = (input: {
  outdoor: readonly (number | null)[];
  home: Home;
}): (number | null)[] => {
  const { outdoor, home } = input;
  let current: number | null = null;
  return outdoor.map((value, hour) => {
    if (value === null) return null;
    const params = paramsFor(home, hour, value);
    const { end, mean } = stepHour(current ?? steadyState(params), params);
    current = end;
    return mean;
  });
};
