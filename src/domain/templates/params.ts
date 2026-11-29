import type { Band } from '../aqi/constants';
import type { HourlyIndex } from '../aqi/hourlyIndex';
import type { Block, Member, Scenario } from '../household/types';
import { round } from '../shared/units';
import { slotMean } from '../swaps/slotSearch';
import type { Change, Swap } from '../swaps/types';
import { worstBand } from '../verdicts/outdoorVerdict';

/** Everything the text templates may mention. All numbers are pre-rounded. */
export interface TextParams {
  readonly name: string;
  readonly kind: string;
  readonly from: number | null;
  readonly to: number | null;
  readonly fromPm: number | null;
  readonly toPm: number | null;
  readonly mode: string | null;
  readonly fromMode: string | null;
  readonly hours: readonly number[];
  readonly band: Band | null;
  readonly doseUg: number;
  readonly pct: number;
  readonly co2Kg: number;
  readonly count: number;
}

export interface ParamsContext {
  readonly scenario: Scenario;
  readonly outdoor: readonly (number | null)[];
  readonly hourly: readonly (HourlyIndex | null)[];
}

const roundOrNull = (v: number | null): number | null => (v === null ? null : round(v));

const targetIds = (change: Change): { memberId: string; blockId: string | undefined } | null => {
  if (!('memberId' in change)) return null;
  return {
    memberId: change.memberId,
    blockId: 'blockId' in change ? change.blockId : change.blockIds[0],
  };
};

const findTarget = (scenario: Scenario, change: Change): { member?: Member; block?: Block } => {
  const ids = targetIds(change);
  const member = scenario.household.members.find((m) => m.id === ids?.memberId);
  const block = member?.blocks.find((b) => b.id === ids?.blockId);
  return { ...(member ? { member } : {}), ...(block ? { block } : {}) };
};

const blockFacts = (block: Block | undefined, ctx: ParamsContext) =>
  block
    ? {
        kind: block.kind,
        from: block.start,
        fromPm: roundOrNull(slotMean(ctx.outdoor, block)),
        fromMode: block.mode ?? null,
        band: worstBand(block, ctx.hourly),
      }
    : { kind: '', from: null, fromPm: null, fromMode: null, band: null };

const moveFacts = (change: Change, block: Block | undefined, ctx: ParamsContext) => {
  if (!('start' in change)) return { to: null, toPm: null };
  const duration = block ? block.end - block.start : 0;
  return {
    to: change.start,
    toPm: roundOrNull(slotMean(ctx.outdoor, { start: change.start, end: change.start + duration })),
  };
};

const memberPct = (swap: Swap, member: Member | undefined): number =>
  round(swap.impact.perMember.find((p) => p.memberId === member?.id)?.dayPct ?? 0);

/** Collects the numbers and names a swap's text may use. */
export const swapParams = (swap: Swap, ctx: ParamsContext): TextParams => {
  const { change } = swap;
  const { member, block } = findTarget(ctx.scenario, change);
  return {
    name: member?.nickname ?? '',
    ...blockFacts(block, ctx),
    ...moveFacts(change, block, ctx),
    mode: change.type === 'mode' ? change.mode : null,
    hours: 'hours' in change ? change.hours : [],
    doseUg: round(swap.impact.doseSavedUg),
    pct: memberPct(swap, member),
    co2Kg: round(swap.impact.co2SavedKg, 1),
    count: change.type === 'batch' ? change.blockIds.length : 0,
  };
};
