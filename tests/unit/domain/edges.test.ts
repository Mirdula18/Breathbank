import { describe, expect, it } from 'vitest';
import { hourlyIndex } from '@/domain/aqi/hourlyIndex';
import { nationalAqi } from '@/domain/aqi/nationalAqi';
import type { Scenario } from '@/domain/household/types';
import { buildLedger } from '@/domain/ledger/buildLedger';
import { applyChange } from '@/domain/swaps/applyChange';
import { evaluate } from '@/domain/swaps/evaluate';
import { errandBatch } from '@/domain/swaps/generators/errandBatch';
import { sealWindows, ventilate } from '@/domain/swaps/generators/homeSwaps';
import { modeShift } from '@/domain/swaps/generators/modeShift';
import { worthKeeping } from '@/domain/swaps/keep';
import { betterStart } from '@/domain/swaps/slotSearch';
import { SWAP_KINDS, type Swap, type SwapContext, type SwapKind } from '@/domain/swaps/types';
import { swapParams } from '@/domain/templates/params';
import { block, flat, h, member, scenario, winterDay } from '../../helpers/scenario';

const ctxFor = (
  s: Scenario,
  outdoor: (number | null)[] = winterDay(),
  nowMinute = 0,
): SwapContext => ({
  scenario: s,
  outdoor,
  hourly: hourlyIndex(outdoor),
  base: buildLedger({ scenario: s, outdoor }),
  nowMinute,
});

describe('AQI dominant pollutant', () => {
  it('names PM10 when it has the highest sub-index', () => {
    const series = {
      pm25: flat(40),
      pm10: flat(400),
      no2: flat(30),
      so2: flat(null),
      o3: flat(null),
      co: flat(null),
    };
    const result = nationalAqi(series, 23);
    expect(result.ok && result.value.dominant).toBe('pm10');
  });
});

describe('applyChange edge cases', () => {
  it('batches errands without distances and changes mode without a distance', () => {
    const a = block({ id: 'a', kind: 'errand', start: h(11), end: h(11, 30) });
    const b = block({ id: 'b', kind: 'errand', start: h(15), end: h(15, 30) });
    const s = scenario([
      member({ blocks: [a, b, block({ id: 'r', kind: 'ride', start: h(9), end: h(10) })] }),
    ]);
    const batched = applyChange(s, {
      type: 'batch',
      memberId: 'm1',
      blockIds: ['a', 'b'],
      start: h(12),
    });
    expect(batched.household.members[0]?.blocks.filter((x) => x.batched)).toHaveLength(1);
    const walked = applyChange(s, { type: 'mode', memberId: 'm1', blockId: 'r', mode: 'walk' });
    expect(walked.household.members[0]?.blocks[2]?.end).toBe(h(9, 5));
  });
});

describe('evaluation edge cases', () => {
  it('handles unknown target blocks and empty-dose days', () => {
    const s = scenario([member()]);
    const swap = evaluate(ctxFor(s, flat(null)), {
      id: 'x',
      kind: 'time_shift',
      memberIds: ['m1'],
      group: 'g',
      effort: 'easy',
      change: { type: 'move', memberId: 'm1', blockId: 'missing', start: h(10) },
    });
    expect(swap.impact.blockDoseUg).toBeNull();
    expect(swap.impact.perMember[0]?.dayPct).toBe(0);
  });
});

const fake = (kind: SwapKind, impact: Partial<Swap['impact']>): Swap => ({
  id: kind,
  kind,
  memberIds: [],
  group: kind,
  effort: 'easy',
  change: { type: 'purifier', hours: [] },
  impact: { perMember: [], doseSavedUg: 0, co2SavedKg: 0, blockDoseUg: null, ...impact },
  score: 0,
  tradeOff: false,
});

describe('keep rules', () => {
  it.each(SWAP_KINDS)('rejects %s with no benefit', (kind) => {
    expect(worthKeeping(fake(kind, {}), 1000)).toBe(false);
  });
  it('accepts each kind above its threshold', () => {
    expect(worthKeeping(fake('time_shift', { doseSavedUg: 20, blockDoseUg: 100 }), 1000)).toBe(
      true,
    );
    expect(worthKeeping(fake('mode_shift', { doseSavedUg: 3 }), 1000)).toBe(true);
    expect(worthKeeping(fake('mode_shift', { co2SavedKg: 0.3 }), 1000)).toBe(true);
    expect(worthKeeping(fake('carpool', { co2SavedKg: 0.3 }), 1000)).toBe(true);
    expect(worthKeeping(fake('errand_batch', { co2SavedKg: 0.1 }), 1000)).toBe(true);
    expect(worthKeeping(fake('move_indoors', { doseSavedUg: 30, blockDoseUg: 100 }), 1000)).toBe(
      true,
    );
    expect(worthKeeping(fake('seal_windows', { doseSavedUg: 20 }), 1000)).toBe(true);
    expect(worthKeeping(fake('ventilate', { doseSavedUg: 1 }), 1000)).toBe(true);
    expect(worthKeeping(fake('purifier', { doseSavedUg: 20 }), 0)).toBe(false);
  });
});

describe('generator edge cases', () => {
  it('betterStart needs a known current slot', () => {
    const walk = block({ kind: 'walk', start: h(5), end: h(6) });
    const outdoor = winterDay().map((v, i) => (i === 5 ? null : v));
    expect(
      betterStart(outdoor, {
        block: walk,
        blocks: [walk],
        duration: 60,
        starts: [h(13)],
        ignoreIds: [walk.id],
      }),
    ).toBeNull();
  });

  it('mode_shift marks walking and cycling as hard', () => {
    const ride = block({
      id: 'r',
      kind: 'ride',
      start: h(9),
      end: h(9, 30),
      mode: 'car_petrol',
      distanceKm: 3,
    });
    const s = scenario([member({ blocks: [ride], feasibleModes: ['cycle', 'walk'] })]);
    expect(modeShift(ctxFor(s)).map((x) => x.effort)).toEqual(['hard', 'hard']);
    const noDistance = scenario([
      member({ blocks: [{ ...ride, distanceKm: 0 }], feasibleModes: ['metro'] }),
    ]);
    expect(modeShift(ctxFor(noDistance))).toEqual([]);
  });

  it('errand_batch ignores errands without motor transport and finds no slot late in the day', () => {
    const e = (id: string, start: number, extra = {}) =>
      block({ id, kind: 'errand', start, end: start + 30, ...extra });
    const noMotor = scenario([
      member({ blocks: [e('a', h(11)), e('b', h(15), { mode: 'walk', distanceKm: 1 })] }),
    ]);
    expect(errandBatch(ctxFor(noMotor))).toEqual([]);
    const motor = { mode: 'car_petrol' as const, distanceKm: 3 };
    const late = scenario([
      member({ blocks: [e('a', h(19, 30), motor), e('b', h(20, 30), motor)] }),
    ]);
    expect(errandBatch(ctxFor(late, winterDay(), h(19, 30)))).toEqual([]);
  });

  it('home swaps do nothing without air data', () => {
    const s = scenario([member()]);
    expect(sealWindows(ctxFor(s, flat(null)))).toEqual([]);
    expect(ventilate(ctxFor(s, flat(null)))).toEqual([]);
  });

  it('template params cope with unknown blocks and missing air', () => {
    const s = scenario([
      member({ blocks: [block({ id: 'w', kind: 'walk', start: h(7), end: h(8) })] }),
    ]);
    const outdoor = flat(null);
    const swap = {
      ...fake('time_shift', {}),
      change: { type: 'move' as const, memberId: 'm1', blockId: 'nope', start: h(9) },
    };
    expect(swapParams(swap, { scenario: s, outdoor, hourly: hourlyIndex(outdoor) })).toMatchObject({
      to: h(9),
      toPm: null,
      from: null,
    });
    const real = { ...swap, change: { ...swap.change, blockId: 'w' } };
    expect(
      swapParams(real, { scenario: s, outdoor, hourly: hourlyIndex(outdoor) }).fromPm,
    ).toBeNull();
  });
});
