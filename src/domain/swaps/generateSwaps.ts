import { carpool } from './generators/carpool';
import { departureShift } from './generators/departureShift';
import { errandBatch } from './generators/errandBatch';
import { purifier, sealWindows, ventilate } from './generators/homeSwaps';
import { modeShift } from './generators/modeShift';
import { moveIndoors } from './generators/moveIndoors';
import { timeShift } from './generators/timeShift';
import { evaluate } from './evaluate';
import { worthKeeping } from './keep';
import type { Swap, SwapContext, SwapGenerator, SwapKind } from './types';

const GENERATORS: Readonly<Record<SwapKind, SwapGenerator>> = {
  time_shift: timeShift,
  departure_shift: departureShift,
  mode_shift: modeShift,
  carpool,
  errand_batch: errandBatch,
  move_indoors: moveIndoors,
  seal_windows: sealWindows,
  ventilate,
  purifier,
};

export const MAX_SWAPS = 12;
const MAX_PER_GROUP = 3;

const capPerGroup = (swaps: readonly Swap[]): Swap[] => {
  const counts = new Map<string, number>();
  return swaps.filter((s) => {
    const count = counts.get(s.group) ?? 0;
    counts.set(s.group, count + 1);
    return count < MAX_PER_GROUP;
  });
};

/** All worthwhile swaps for the day, best first (MODELS §7). */
export const generateSwaps = (ctx: SwapContext): Swap[] => {
  const evaluated = Object.values(GENERATORS)
    .flatMap((generate) => generate(ctx))
    .map((candidate) => evaluate(ctx, candidate))
    .filter((swap) => worthKeeping(swap, ctx.base.totals.doseUg))
    .sort((a, b) => b.score - a.score);
  return capPerGroup(evaluated).slice(0, MAX_SWAPS);
};

/** IDs from `accepted` that conflict with `swap` (same exclusivity group). */
export const conflictsWith = (swap: Swap, accepted: readonly Swap[]): Swap[] =>
  accepted.filter((a) => a.group === swap.group && a.id !== swap.id);
