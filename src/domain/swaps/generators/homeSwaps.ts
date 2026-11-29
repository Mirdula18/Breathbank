import { hourShares } from '../../dose/slots';
import type { Scenario } from '../../household/types';
import { fillGaps } from '../../routine/fillGaps';
import { at } from '../../shared/arrays';
import { HOURS_PER_DAY } from '../../shared/time';
import type { SwapCandidate, SwapContext } from '../types';

const DAYTIME = { from: 8, to: 18 };
const VENT_HOURS = 2;

const futureHours = (now: number): number[] =>
  Array.from({ length: HOURS_PER_DAY }, (_, h) => h).filter((h) => (h + 1) * 60 > now);

const memberIds = (scenario: Scenario): string[] => scenario.household.members.map((m) => m.id);

/** Hours in which at least one member is at home. */
export const occupiedHours = (scenario: Scenario): Set<number> =>
  new Set(
    scenario.household.members.flatMap((m) =>
      fillGaps(m.blocks)
        .filter((b) => b.place === 'home')
        .flatMap((b) => hourShares(b).map((s) => s.hour)),
    ),
  );

const known = (values: readonly (number | null)[]): number[] =>
  values.filter((v): v is number => v !== null);

/** Keeps windows shut during the dirtiest third of the remaining day. */
export const sealWindows = (ctx: SwapContext): SwapCandidate[] => {
  const sorted = known(ctx.outdoor).sort((a, b) => b - a);
  const threshold = sorted[Math.floor(sorted.length / 3)] ?? Infinity;
  const hours = futureHours(ctx.nowMinute).filter(
    (h) => ctx.scenario.home.windows[h] !== 'sealed' && (at(ctx.outdoor, h) ?? -1) >= threshold,
  );
  if (hours.length === 0) return [];
  return [
    {
      id: `seal_windows:${hours.join('-')}`,
      kind: 'seal_windows',
      memberIds: memberIds(ctx.scenario),
      group: 'windows-seal',
      effort: 'easy',
      change: { type: 'windows', hours, state: 'sealed' },
    },
  ];
};

const cleanerOutside = (ctx: SwapContext, hour: number): { hour: number; outdoor: number }[] => {
  const outdoor = at(ctx.outdoor, hour);
  const indoor = at(ctx.base.homeIndoor, hour);
  return outdoor !== null && indoor !== null && outdoor < indoor ? [{ hour, outdoor }] : [];
};

/** Airs the home in the two cleanest daytime hours when outdoor air is cleaner than indoor. */
export const ventilate = (ctx: SwapContext): SwapCandidate[] => {
  const hours = futureHours(ctx.nowMinute)
    .filter((h) => h >= DAYTIME.from && h < DAYTIME.to && ctx.scenario.home.windows[h] !== 'open')
    .flatMap((h) => cleanerOutside(ctx, h))
    .sort((a, b) => a.outdoor - b.outdoor)
    .slice(0, VENT_HOURS)
    .map((c) => c.hour)
    .sort((a, b) => a - b);
  if (hours.length === 0) return [];
  return [
    {
      id: `ventilate:${hours.join('-')}`,
      kind: 'ventilate',
      memberIds: memberIds(ctx.scenario),
      group: 'windows-vent',
      effort: 'easy',
      change: { type: 'windows', hours, state: 'open' },
    },
  ];
};

/** Runs the purifier whenever someone is home and it is currently off. */
export const purifier = (ctx: SwapContext): SwapCandidate[] => {
  if (ctx.scenario.home.purifierCadrM3h <= 0) return [];
  const occupied = occupiedHours(ctx.scenario);
  const hours = futureHours(ctx.nowMinute).filter(
    (h) => occupied.has(h) && ctx.scenario.home.purifierOn[h] !== true,
  );
  if (hours.length === 0) return [];
  return [
    {
      id: `purifier:${hours.join('-')}`,
      kind: 'purifier',
      memberIds: memberIds(ctx.scenario),
      group: 'purifier',
      effort: 'easy',
      change: { type: 'purifier', hours },
    },
  ];
};
