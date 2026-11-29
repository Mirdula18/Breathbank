import { bandRank } from '../../aqi/subIndex';
import { worstBand } from '../../verdicts/outdoorVerdict';
import { blockGroup, futureBlocks } from '../slotSearch';
import type { SwapCandidate, SwapContext } from '../types';

const POOR = bandRank('poor');

/** Moves vigorous outdoor activity indoors when the air during it is Poor or worse. */
export const moveIndoors = (ctx: SwapContext): SwapCandidate[] =>
  futureBlocks(ctx.scenario.household.members, ctx.nowMinute).flatMap(({ memberId, block }) => {
    if (block.place !== 'outdoor' || block.intensity !== 'high') return [];
    const band = worstBand(block, ctx.hourly);
    if (band === null || bandRank(band) < POOR) return [];
    return [
      {
        id: `move_indoors:${memberId}:${block.id}`,
        kind: 'move_indoors',
        memberIds: [memberId],
        group: blockGroup(memberId, block.id),
        effort: 'some',
        change: { type: 'indoors', memberId, blockId: block.id },
      },
    ];
  });
