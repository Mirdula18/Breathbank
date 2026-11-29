import type { Mode } from '../../household/types';
import { CAR_MODES } from '../../impact/emissionFactors';
import { travelMinutes } from '../../impact/speeds';
import { isFree } from '../../routine/validate';
import { blockGroup, futureBlocks } from '../slotSearch';
import type { Effort, SwapCandidate, SwapContext } from '../types';

const ACTIVE: ReadonlySet<Mode> = new Set(['walk', 'cycle']);

const effortFor = (mode: Mode): Effort => (ACTIVE.has(mode) ? 'hard' : 'some');

/** Switches a trip to each other feasible mode that still fits the day. */
export const modeShift = (ctx: SwapContext): SwapCandidate[] =>
  futureBlocks(ctx.scenario.household.members, ctx.nowMinute).flatMap(
    ({ memberId, block, blocks }) => {
      const member = ctx.scenario.household.members.find((m) => m.id === memberId);
      const distance = block.distanceKm ?? 0;
      if (block.place !== 'transit' || !block.mode || distance <= 0 || !member) return [];
      return member.feasibleModes
        .filter((mode) => mode !== block.mode && !CAR_MODES.has(mode))
        .filter((mode) =>
          isFree(blocks, { start: block.start, end: block.start + travelMinutes(distance, mode) }, [
            block.id,
          ]),
        )
        .map((mode) => ({
          id: `mode_shift:${memberId}:${block.id}:${mode}`,
          kind: 'mode_shift' as const,
          memberIds: [memberId],
          group: blockGroup(memberId, block.id),
          effort: effortFor(mode),
          change: { type: 'mode' as const, memberId, blockId: block.id, mode },
        }));
    },
  );
