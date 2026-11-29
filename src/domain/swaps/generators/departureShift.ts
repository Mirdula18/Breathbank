import { betterStart, futureBlocks, moveSwap } from '../slotSearch';
import type { SwapCandidate, SwapContext } from '../types';

const OFFSETS_MIN = [-60, -30, 30, 60];

/** Leaves up to an hour earlier or later when that hour is cleaner. */
export const departureShift = (ctx: SwapContext): SwapCandidate[] =>
  futureBlocks(ctx.scenario.household.members, ctx.nowMinute).flatMap(
    ({ memberId, block, blocks }) => {
      if (block.place !== 'transit') return [];
      const duration = block.end - block.start;
      const starts = OFFSETS_MIN.map((o) => block.start + o).filter((s) => s >= ctx.nowMinute);
      const best = betterStart(ctx.outdoor, {
        block,
        blocks,
        duration,
        starts,
        ignoreIds: [block.id],
      });
      return best === null
        ? []
        : [
            moveSwap({
              kind: 'departure_shift',
              memberId,
              blockId: block.id,
              start: best,
              effort: 'some',
            }),
          ];
    },
  );
