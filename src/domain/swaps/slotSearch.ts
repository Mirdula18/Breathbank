import { hourShares } from '../dose/slots';
import type { Block } from '../household/types';
import { isFree } from '../routine/validate';
import type { Effort, SwapCandidate } from './types';

/** Minute-weighted mean outdoor PM2.5 over a slot, or null when no hour is known. */
export const slotMean = (
  outdoor: readonly (number | null)[],
  slot: Pick<Block, 'start' | 'end'>,
): number | null => {
  let sum = 0;
  let minutes = 0;
  for (const share of hourShares(slot)) {
    const value = outdoor[share.hour] ?? null;
    if (value === null) continue;
    sum += value * share.minutes;
    minutes += share.minutes;
  }
  return minutes === 0 ? null : sum / minutes;
};

export interface SlotQuery {
  readonly blocks: readonly Block[];
  readonly duration: number;
  readonly starts: readonly number[];
  readonly ignoreIds: readonly string[];
}

const cleanest = (
  outdoor: readonly (number | null)[],
  query: SlotQuery,
): { start: number; mean: number } | null => {
  let best: { start: number; mean: number } | null = null;
  for (const start of query.starts) {
    const slot = { start, end: start + query.duration };
    if (!isFree(query.blocks, slot, query.ignoreIds)) continue;
    const mean = slotMean(outdoor, slot);
    if (mean !== null && (best === null || mean < best.mean)) best = { start, mean };
  }
  return best;
};

/** Start time among `starts` with the lowest outdoor mean that fits without overlaps. */
export const cleanestStart = (
  outdoor: readonly (number | null)[],
  query: SlotQuery,
): number | null => cleanest(outdoor, query)?.start ?? null;

const STEP_MIN = 30;

/** Start times every 30 minutes from `from` to `to` inclusive, not before `now`. */
export const startsBetween = (range: { from: number; to: number; now: number }): number[] => {
  const first = Math.max(range.from, Math.ceil(range.now / STEP_MIN) * STEP_MIN);
  const starts: number[] = [];
  for (let t = first; t <= range.to; t += STEP_MIN) starts.push(t);
  return starts;
};

/** Every explicit block of every member that starts at or after `now`. */
export const futureBlocks = (
  members: readonly { id: string; blocks: readonly Block[] }[],
  now: number,
): { memberId: string; block: Block; blocks: readonly Block[] }[] =>
  members.flatMap((m) =>
    m.blocks
      .filter((b) => b.start >= now)
      .map((block) => ({ memberId: m.id, block, blocks: m.blocks })),
  );

/** Group key for swaps that change the same block. */
export const blockGroup = (memberId: string, blockId: string): string =>
  `block:${memberId}:${blockId}`;

/** A cleaner start than the block's current one, or null when none improves on it. */
export const betterStart = (
  outdoor: readonly (number | null)[],
  query: SlotQuery & { readonly block: Block },
): number | null => {
  const best = cleanest(outdoor, query);
  const current = slotMean(outdoor, query.block);
  return best !== null && current !== null && best.mean < current ? best.start : null;
};

/** Builds a swap that moves one block to a new start time. */
export const moveSwap = (args: {
  readonly kind: 'time_shift' | 'departure_shift';
  readonly memberId: string;
  readonly blockId: string;
  readonly start: number;
  readonly effort: Effort;
}): SwapCandidate => ({
  id: `${args.kind}:${args.memberId}:${args.blockId}:${String(args.start)}`,
  kind: args.kind,
  memberIds: [args.memberId],
  group: blockGroup(args.memberId, args.blockId),
  effort: args.effort,
  change: { type: 'move', memberId: args.memberId, blockId: args.blockId, start: args.start },
});
