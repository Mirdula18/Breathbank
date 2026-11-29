import type { Block, Member } from '../../household/types';
import { cleanestStart, startsBetween } from '../slotSearch';
import type { SwapCandidate, SwapContext } from '../types';

const WINDOW = { from: 10 * 60, to: 20 * 60 };
const MOTOR: ReadonlySet<string> = new Set([
  'car_petrol',
  'car_diesel',
  'car_ac_recirc',
  'two_wheeler',
  'auto_cng',
]);

const batchable = (b: Block, now: number): boolean =>
  b.kind === 'errand' &&
  !b.batched &&
  b.start >= now &&
  (b.distanceKm ?? 0) > 0 &&
  MOTOR.has(b.mode ?? '');

const batchFor = (member: Member, ctx: SwapContext): SwapCandidate[] => {
  const errands = member.blocks.filter((b) => batchable(b, ctx.nowMinute));
  if (errands.length < 2) return [];
  const duration = errands.reduce((sum, b) => sum + (b.end - b.start), 0);
  const starts = startsBetween({ from: WINDOW.from, to: WINDOW.to - duration, now: ctx.nowMinute });
  const ids = errands.map((b) => b.id);
  const start = cleanestStart(ctx.outdoor, {
    blocks: member.blocks,
    duration,
    starts,
    ignoreIds: ids,
  });
  if (start === null) return [];
  return [
    {
      id: `errand_batch:${member.id}:${String(start)}`,
      kind: 'errand_batch',
      memberIds: [member.id],
      group: `errands:${member.id}`,
      effort: 'some',
      change: { type: 'batch', memberId: member.id, blockIds: ids, start },
    },
  ];
};

/** Combines two or more motorised errands into one trip in the cleanest common slot. */
export const errandBatch = (ctx: SwapContext): SwapCandidate[] =>
  ctx.scenario.household.members.flatMap((member) => batchFor(member, ctx));
