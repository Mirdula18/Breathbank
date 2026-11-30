import type { AgeBand, Intensity } from '../household/types';

// Source: docs/MODELS.md §3 — US EPA Exposure Factors Handbook (2011), Chapter 6,
// Table 6-2, mean short-term inhalation rates, males and females combined, m³/min.
// Order: sleep, sedentary, light, moderate, high.
type Row = readonly [number, number, number, number, number];

const RATES: Readonly<Record<AgeBand, Row>> = {
  infant: [3.0e-3, 3.1e-3, 7.6e-3, 1.4e-2, 2.6e-2],
  toddler: [4.5e-3, 4.7e-3, 1.2e-2, 2.1e-2, 3.8e-2],
  child_3_5: [4.3e-3, 4.5e-3, 1.1e-2, 2.1e-2, 3.7e-2],
  child_6_10: [4.5e-3, 4.8e-3, 1.1e-2, 2.2e-2, 4.2e-2],
  teen_11_15: [5.0e-3, 5.4e-3, 1.3e-2, 2.5e-2, 4.9e-2],
  youth_16_20: [4.9e-3, 5.3e-3, 1.2e-2, 2.6e-2, 4.9e-2],
  adult_21_40: [4.6e-3, 4.3e-3, 1.2e-2, 2.7e-2, 4.9e-2],
  adult_41_60: [5.0e-3, 4.8e-3, 1.3e-2, 2.8e-2, 5.2e-2],
  senior_61_70: [5.2e-3, 4.9e-3, 1.2e-2, 2.6e-2, 4.7e-2],
  senior_71_plus: [5.3e-3, 5.0e-3, 1.2e-2, 2.5e-2, 4.7e-2],
};

const COLUMN: Readonly<Record<Intensity, 0 | 1 | 2 | 3 | 4>> = {
  sleep: 0,
  sedentary: 1,
  light: 2,
  moderate: 3,
  high: 4,
};

/** Mean inhalation rate in m³ per minute for an age band and activity intensity. */
export const inhalationRate = (age: AgeBand, intensity: Intensity): number =>
  RATES[age][COLUMN[intensity]];
