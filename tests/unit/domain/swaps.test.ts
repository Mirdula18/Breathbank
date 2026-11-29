import { describe, expect, it } from 'vitest';
import { hourlyIndex } from '@/domain/aqi/hourlyIndex';
import type { Member, Scenario } from '@/domain/household/types';
import { buildLedger } from '@/domain/ledger/buildLedger';
import { applyChange, applyChanges } from '@/domain/swaps/applyChange';
import { evaluate, isTradeOff, scoreOf } from '@/domain/swaps/evaluate';
import { carpool } from '@/domain/swaps/generators/carpool';
import { departureShift } from '@/domain/swaps/generators/departureShift';
import { errandBatch } from '@/domain/swaps/generators/errandBatch';
import {
  occupiedHours,
  purifier,
  sealWindows,
  ventilate,
} from '@/domain/swaps/generators/homeSwaps';
import { modeShift } from '@/domain/swaps/generators/modeShift';
import { moveIndoors } from '@/domain/swaps/generators/moveIndoors';
import { timeShift } from '@/domain/swaps/generators/timeShift';
import { conflictsWith, generateSwaps, MAX_SWAPS } from '@/domain/swaps/generateSwaps';
import { worthKeeping } from '@/domain/swaps/keep';
import { cleanestStart, slotMean, startsBetween } from '@/domain/swaps/slotSearch';
import type { SwapContext } from '@/domain/swaps/types';
import { block, flat, h, member, scenario, winterDay } from '../../helpers/scenario';

const park = block({
  id: 'park',
  kind: 'play_active',
  start: h(17),
  end: h(18),
  flex: { earliest: h(11), latest: h(18) },
});
const walk = block({
  id: 'walk',
  kind: 'walk',
  start: h(6, 30),
  end: h(7, 15),
  flex: { earliest: h(6), latest: h(16) },
});
const ride = block({
  id: 'ride',
  kind: 'ride',
  start: h(9),
  end: h(9, 45),
  mode: 'car_petrol',
  distanceKm: 14,
});
const errandA = block({
  id: 'e1',
  kind: 'errand',
  start: h(11),
  end: h(11, 30),
  mode: 'two_wheeler',
  distanceKm: 4,
});
const errandB = block({
  id: 'e2',
  kind: 'errand',
  start: h(18),
  end: h(18, 30),
  mode: 'two_wheeler',
  distanceKm: 6,
});

const family = (): Scenario =>
  scenario(
    [
      member({
        id: 'aarav',
        nickname: 'Aarav',
        ageBand: 'child_3_5',
        sensitivities: ['asthma'],
        blocks: [park],
      }),
      member({ id: 'nani', nickname: 'Nani', ageBand: 'senior_71_plus', blocks: [walk] }),
      member({
        id: 'priya',
        nickname: 'Priya',
        blocks: [ride, errandA, errandB],
        feasibleModes: ['metro', 'bus', 'car_diesel'],
      }),
    ],
    { purifierCadrM3h: 250 },
  );

const ctxFor = (
  s: Scenario,
  nowMinute = 0,
  outdoor: (number | null)[] = winterDay(),
): SwapContext => ({
  scenario: s,
  outdoor,
  hourly: hourlyIndex(outdoor),
  base: buildLedger({ scenario: s, outdoor }),
  nowMinute,
});

describe('slot search', () => {
  it('computes minute-weighted means', () => {
    expect(slotMean([100, 200], { start: 30, end: 90 })).toBe(150);
    expect(slotMean([null], { start: 0, end: 60 })).toBeNull();
  });
  it('lists starts from now on', () => {
    expect(startsBetween({ from: h(10), to: h(11), now: h(10, 10) })).toEqual([h(10, 30), h(11)]);
  });
  it('returns null when no start fits', () => {
    expect(
      cleanestStart(winterDay(), { blocks: [ride], duration: 60, starts: [h(9)], ignoreIds: [] }),
    ).toBeNull();
  });
});

describe('generators', () => {
  const ctx = ctxFor(family());

  it('time_shift moves flexible outdoor blocks to the cleanest slot', () => {
    const swaps = timeShift(ctx);
    expect(swaps.map((s) => s.change)).toEqual([
      { type: 'move', memberId: 'aarav', blockId: 'park', start: h(13) },
      { type: 'move', memberId: 'nani', blockId: 'walk', start: h(13) },
    ]);
  });

  it('time_shift skips blocks already in the cleanest slot or in the past', () => {
    const atBest = family();
    const moved = applyChange(atBest, {
      type: 'move',
      memberId: 'aarav',
      blockId: 'park',
      start: h(13),
    });
    expect(timeShift(ctxFor(moved)).some((s) => s.memberIds.includes('aarav'))).toBe(false);
    expect(timeShift(ctxFor(family(), h(20)))).toEqual([]);
  });

  it('departure_shift looks one hour either side', () => {
    const swaps = departureShift(ctx);
    expect(swaps[0]?.change).toEqual({
      type: 'move',
      memberId: 'priya',
      blockId: 'ride',
      start: h(10),
    });
    expect(departureShift(ctxFor(family(), 0, flat(100)))).toEqual([]);
  });

  it('mode_shift offers feasible non-car modes only', () => {
    expect(modeShift(ctx).map((s) => s.id)).toEqual([
      'mode_shift:priya:ride:metro',
      'mode_shift:priya:ride:bus',
    ]);
  });

  it('carpool applies to single-occupant car trips', () => {
    expect(carpool(ctx)).toHaveLength(1);
    const shared = applyChange(family(), {
      type: 'occupants',
      memberId: 'priya',
      blockId: 'ride',
      occupants: 2,
    });
    expect(carpool(ctxFor(shared))).toEqual([]);
  });

  it('errand_batch combines motorised errands', () => {
    const swaps = errandBatch(ctx);
    expect(swaps).toHaveLength(1);
    expect(swaps[0]?.change).toMatchObject({ type: 'batch', blockIds: ['e1', 'e2'] });
    expect(errandBatch(ctxFor(family(), h(17)))).toEqual([]);
  });

  it('move_indoors targets vigorous outdoor activity in Poor or worse air', () => {
    expect(moveIndoors(ctx).map((s) => s.id)).toEqual(['move_indoors:aarav:park']);
    expect(moveIndoors(ctxFor(family(), 0, flat(20)))).toEqual([]);
    expect(moveIndoors(ctxFor(family(), 0, flat(null)))).toEqual([]);
  });

  it('home swaps seal dirty hours, air clean hours and schedule the purifier', () => {
    const seal = sealWindows(ctx)[0];
    expect(seal?.change.type).toBe('windows');
    expect(ventilate(ctx)).toEqual([]);
    expect(purifier(ctx)[0]?.change).toMatchObject({ type: 'purifier' });
    expect(occupiedHours(family()).has(3)).toBe(true);
  });

  it('home swaps return nothing when there is nothing to change', () => {
    const sealed = scenario([member()], {
      windows: flat(0).map(() => 'sealed' as const),
      purifierCadrM3h: 0,
    });
    expect(sealWindows(ctxFor(sealed))).toEqual([]);
    expect(purifier(ctxFor(sealed))).toEqual([]);
    const allOn = scenario([member()], {
      purifierCadrM3h: 200,
      purifierOn: flat(0).map(() => true),
    });
    expect(purifier(ctxFor(allOn))).toEqual([]);
  });

  it('ventilate opens the cleanest daytime hours when outdoor beats indoor', () => {
    const outdoor = winterDay().map((v, i) => (i === 13 || i === 14 ? 5 : v));
    const swaps = ventilate(ctxFor(family(), 0, outdoor));
    expect(swaps[0]?.change).toEqual({ type: 'windows', hours: [13, 14], state: 'open' });
  });
});

describe('applyChange', () => {
  it('applies every change type', () => {
    const s = family();
    const mode = applyChange(s, {
      type: 'mode',
      memberId: 'priya',
      blockId: 'ride',
      mode: 'metro',
    });
    expect(mode.household.members[2]?.blocks[0]).toMatchObject({ mode: 'metro', end: h(9, 30) });
    const indoors = applyChange(s, { type: 'indoors', memberId: 'aarav', blockId: 'park' });
    expect(indoors.household.members[0]?.blocks[0]?.place).toBe('indoor_other');
    const batch = applyChange(s, {
      type: 'batch',
      memberId: 'priya',
      blockIds: ['e1', 'e2'],
      start: h(13),
    });
    const errands = batch.household.members[2]?.blocks.filter((b) => b.kind === 'errand');
    expect(errands?.map((b) => [b.start, b.batched])).toEqual([
      [h(13), true],
      [h(13, 30), false],
    ]);
    const windows = applyChange(s, { type: 'windows', hours: [1], state: 'open' });
    expect(windows.home.windows[1]).toBe('open');
    const both = applyChanges(s, [
      { type: 'purifier', hours: [2] },
      { type: 'move', memberId: 'aarav', blockId: 'park', start: h(13) },
    ]);
    expect(both.home.purifierOn[2]).toBe(true);
    expect(both.household.members[0]?.blocks[0]?.start).toBe(h(13));
  });

  it('leaves blocks alone when batching an empty selection', () => {
    const s = applyChange(family(), {
      type: 'batch',
      memberId: 'priya',
      blockIds: [],
      start: h(13),
    });
    expect(s.household.members[2]?.blocks).toEqual(family().household.members[2]?.blocks);
  });
});

describe('evaluation and ranking', () => {
  const ctx = ctxFor(family());

  it('measures impact by re-running the ledger', () => {
    const [shift] = timeShift(ctx);
    if (!shift) throw new Error('expected a swap');
    const swap = evaluate(ctx, shift);
    expect(swap.impact.doseSavedUg).toBeGreaterThan(5);
    expect(swap.impact.blockDoseUg).toBeGreaterThan(swap.impact.doseSavedUg);
    expect(swap.impact.perMember.find((m) => m.memberId === 'aarav')?.dayPct).toBeGreaterThan(0);
    expect(swap.tradeOff).toBe(false);
    expect(worthKeeping(swap, ctx.base.totals.doseUg)).toBe(true);
  });

  it('flags trade-offs in either direction', () => {
    const impact = { perMember: [], blockDoseUg: null };
    expect(isTradeOff({ ...impact, doseSavedUg: -10, co2SavedKg: 1 })).toBe(true);
    expect(isTradeOff({ ...impact, doseSavedUg: 10, co2SavedKg: -1 })).toBe(true);
    expect(isTradeOff({ ...impact, doseSavedUg: 10, co2SavedKg: 1 })).toBe(false);
  });

  it('weights sensitive members and effort', () => {
    const impact = {
      perMember: [{ memberId: 'aarav', doseSavedUg: 100, dayPct: 1 }],
      doseSavedUg: 100,
      co2SavedKg: 0,
      blockDoseUg: 200,
    };
    const easy = scoreOf(ctx.base, { impact, effort: 'easy' });
    const hard = scoreOf(ctx.base, { impact, effort: 'hard' });
    expect(hard).toBeCloseTo(easy * 0.7);
    const adult = scoreOf(ctx.base, {
      impact: { ...impact, perMember: [{ memberId: 'priya', doseSavedUg: 100, dayPct: 1 }] },
      effort: 'easy',
    });
    expect(easy).toBeGreaterThan(adult);
    expect(
      scoreOf(ctx.base, {
        impact: { ...impact, perMember: [{ memberId: 'ghost', doseSavedUg: 1, dayPct: 1 }] },
        effort: 'easy',
      }),
    ).toBe(0);
  });

  it('generates, filters, ranks and caps swaps', () => {
    const swaps = generateSwaps(ctx);
    expect(swaps.length).toBeGreaterThan(4);
    expect(swaps.length).toBeLessThanOrEqual(MAX_SWAPS);
    expect(swaps.map((s) => s.score)).toEqual([...swaps].map((s) => s.score).sort((a, b) => b - a));
    expect(swaps.some((s) => s.kind === 'carpool')).toBe(true);
    const groupCounts = swaps.reduce<Record<string, number>>(
      (acc, s) => ({ ...acc, [s.group]: (acc[s.group] ?? 0) + 1 }),
      {},
    );
    expect(Math.max(...Object.values(groupCounts))).toBeLessThanOrEqual(3);
  });

  it('finds conflicts within a group', () => {
    const swaps = generateSwaps(ctx);
    const parkSwaps = swaps.filter((s) => s.group === 'block:aarav:park');
    expect(parkSwaps.length).toBeGreaterThan(1);
    const [first, second] = parkSwaps as [(typeof parkSwaps)[0], (typeof parkSwaps)[0]];
    expect(conflictsWith(first, [second])).toEqual([second]);
    expect(conflictsWith(first, [first])).toEqual([]);
  });

  it('keeps nothing on a clean, flat day', () => {
    const calm: Member[] = [member({ blocks: [park] })];
    expect(
      generateSwaps(
        ctxFor(scenario(calm, { windows: flat(0).map(() => 'sealed' as const) }), 0, flat(10)),
      ),
    ).toEqual([]);
  });
});
