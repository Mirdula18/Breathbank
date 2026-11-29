import type { Block } from '../household/types';
import { at } from '../shared/arrays';
import { err, ok, type Result } from '../shared/result';
import { MINUTES_PER_DAY } from '../shared/time';

export type RoutineError = 'bad-time' | 'overlap';

const inDay = (block: Block): boolean =>
  block.start >= 0 && block.end <= MINUTES_PER_DAY && block.end > block.start;

/** True when no two blocks overlap (end is exclusive). */
export const hasOverlap = (blocks: readonly Block[]): boolean => {
  const sorted = [...blocks].sort((a, b) => a.start - b.start);
  return sorted.some((block, i) => i > 0 && block.start < at(sorted, i - 1).end);
};

/** Checks times are within the day and blocks do not overlap. */
export const validateBlocks = (
  blocks: readonly Block[],
): Result<readonly Block[], RoutineError> => {
  if (!blocks.every(inDay)) return err('bad-time');
  if (hasOverlap(blocks)) return err('overlap');
  return ok(blocks);
};

/** True when [start, end) is inside the day and overlaps no block outside `ignoreIds`. */
export const isFree = (
  blocks: readonly Block[],
  slot: { readonly start: number; readonly end: number },
  ignoreIds: readonly string[] = [],
): boolean =>
  slot.start >= 0 &&
  slot.end <= MINUTES_PER_DAY &&
  blocks.every((b) => ignoreIds.includes(b.id) || b.end <= slot.start || b.start >= slot.end);
