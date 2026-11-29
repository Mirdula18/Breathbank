import { betterStart, futureBlocks, moveSwap, startsBetween } from '../slotSearch';
import type { SwapCandidate, SwapContext } from '../types';

/** Moves flexible outdoor activities to the cleanest start within their flex window. */
export const timeShift = (ctx: SwapContext): SwapCandidate[] =>
  futureBlocks(ctx.scenario.household.members, ctx.nowMinute).flatMap(
    ({ memberId, block, blocks }) => {
      if (block.place !== 'outdoor' || !block.flex) return [];
      const duration = block.end - block.start;
      const starts = startsBetween({
        from: block.flex.earliest,
        to: block.flex.latest - duration,
        now: ctx.nowMinute,
      });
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
              kind: 'time_shift',
              memberId,
              blockId: block.id,
              start: best,
              effort: 'easy',
            }),
          ];
    },
  );
