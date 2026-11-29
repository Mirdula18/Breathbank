import { CAR_MODES } from '../../impact/emissionFactors';
import { blockGroup, futureBlocks } from '../slotSearch';
import type { SwapCandidate, SwapContext } from '../types';

/** Shares a car trip with one other person. */
export const carpool = (ctx: SwapContext): SwapCandidate[] =>
  futureBlocks(ctx.scenario.household.members, ctx.nowMinute).flatMap(({ memberId, block }) => {
    if (block.place !== 'transit' || !block.mode || !CAR_MODES.has(block.mode)) return [];
    if ((block.occupants ?? 1) > 1) return [];
    return [
      {
        id: `carpool:${memberId}:${block.id}`,
        kind: 'carpool',
        memberIds: [memberId],
        group: blockGroup(memberId, block.id),
        effort: 'some',
        change: { type: 'occupants', memberId, blockId: block.id, occupants: 2 },
      },
    ];
  });
