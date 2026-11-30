import type { WindowState } from '../household/types';

// Typical values for a single-zone mass-balance model of indoor PM2.5.

/** Fraction of outdoor PM2.5 that survives entry through the building shell. */
export const PENETRATION = 0.8;

/** Indoor PM2.5 deposition (loss to surfaces), per hour. */
export const DEPOSITION_PER_H = 0.2;

/** Air changes per hour by window state. */
export const AIR_EXCHANGE_PER_H: Readonly<Record<WindowState, number>> = {
  sealed: 0.3,
  normal: 1.0,
  open: 4.0,
};

/** Euler sub-steps per hour (10-minute steps). */
export const STEPS_PER_HOUR = 6;

/** AHAM/US EPA sizing rule: smoke CADR (CFM) ≥ 2/3 × floor area (ft²). */
export const CADR_PER_FT2 = 2 / 3;
