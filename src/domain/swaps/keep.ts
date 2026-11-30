import type { Swap, SwapKind } from './types';

// Thresholds below which a swap is not worth showing.
const MIN_BLOCK_SHARE = 0.1;
const MIN_INDOOR_SHARE = 0.2;
const MIN_DOSE_UG = 5;
const MIN_CARPOOL_KG = 0.2;
const MIN_HOUSEHOLD_SHARE = 0.01;

type Rule = (swap: Swap, householdDoseUg: number) => boolean;

const blockShare = (swap: Swap): number =>
  swap.impact.blockDoseUg ? swap.impact.doseSavedUg / swap.impact.blockDoseUg : 0;

const movedEnough: Rule = (s) =>
  s.impact.doseSavedUg >= MIN_DOSE_UG && blockShare(s) >= MIN_BLOCK_SHARE;
const householdEnough: Rule = (s, total) =>
  total > 0 && s.impact.doseSavedUg / total >= MIN_HOUSEHOLD_SHARE;

const RULES: Readonly<Record<SwapKind, Rule>> = {
  time_shift: movedEnough,
  departure_shift: movedEnough,
  mode_shift: (s) => s.impact.co2SavedKg > 0 || s.impact.doseSavedUg > 0,
  carpool: (s) => s.impact.co2SavedKg >= MIN_CARPOOL_KG,
  errand_batch: (s) => s.impact.co2SavedKg > 0,
  move_indoors: (s) => blockShare(s) >= MIN_INDOOR_SHARE,
  seal_windows: householdEnough,
  ventilate: (s) => s.impact.doseSavedUg > 0,
  purifier: householdEnough,
};

/** True when a swap clears its kind's minimum-benefit threshold. */
export const worthKeeping = (swap: Swap, householdDoseUg: number): boolean =>
  RULES[swap.kind](swap, householdDoseUg);
