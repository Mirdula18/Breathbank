import { describe, expect, it } from 'vitest';
import { hourlyIndex } from '@/domain/aqi/hourlyIndex';
import { buildLedger } from '@/domain/ledger/buildLedger';
import { generateSwaps } from '@/domain/swaps/generateSwaps';
import { evaluate } from '@/domain/swaps/evaluate';
import { SWAP_KINDS, type Swap, type SwapKind } from '@/domain/swaps/types';
import { clock, hoursText, num } from '@/domain/templates/format';
import { hourRanges } from '@/domain/templates/hours';
import { swapParams } from '@/domain/templates/params';
import { swapText } from '@/domain/templates/swapText';
import { SWAP_TEXT_EN } from '@/domain/templates/swapTextEn';
import { SWAP_TEXT_HI } from '@/domain/templates/swapTextHi';
import { TIP_TEXT, tipsFor } from '@/domain/templates/tips';
import { block, h, member, scenario, winterDay } from '../../helpers/scenario';

const s = scenario(
  [
    member({
      id: 'aarav',
      nickname: 'Aarav',
      ageBand: 'child_3_5',
      blocks: [
        block({
          id: 'park',
          kind: 'play_active',
          start: h(17),
          end: h(18),
          flex: { earliest: h(11), latest: h(18) },
        }),
      ],
    }),
    member({
      id: 'priya',
      nickname: 'Priya',
      blocks: [
        block({
          id: 'ride',
          kind: 'ride',
          start: h(9),
          end: h(9, 45),
          mode: 'car_petrol',
          distanceKm: 14,
        }),
        block({
          id: 'e1',
          kind: 'errand',
          start: h(11),
          end: h(11, 30),
          mode: 'two_wheeler',
          distanceKm: 4,
        }),
        block({
          id: 'e2',
          kind: 'errand',
          start: h(18),
          end: h(18, 30),
          mode: 'two_wheeler',
          distanceKm: 6,
        }),
      ],
      feasibleModes: ['metro'],
    }),
  ],
  { purifierCadrM3h: 250 },
);
const outdoor = winterDay();
const hourly = hourlyIndex(outdoor);
const ctx = {
  scenario: s,
  outdoor,
  hourly,
  base: buildLedger({ scenario: s, outdoor }),
  nowMinute: 0,
};

describe('format helpers', () => {
  it('formats clocks, hour ranges and numbers', () => {
    expect(clock(null, 'en')).toBe('');
    expect(clock(h(17, 30), 'en')).toBe('5:30 pm');
    expect(clock(h(17, 30), 'hi')).toBe('17:30 बजे');
    expect(hourRanges([21, 17, 18])).toEqual([
      { start: 17, end: 19 },
      { start: 21, end: 22 },
    ]);
    expect(hoursText([17, 18], 'en')).toBe('5 pm–7 pm');
    expect(num(12345)).toBe('12,345');
  });
});

describe('swap text', () => {
  const swaps = generateSwaps(ctx);

  it('produces a title and explanation for every generated swap in both languages', () => {
    for (const swap of swaps) {
      for (const language of ['en', 'hi'] as const) {
        const text = swapText(swap, { scenario: s, outdoor, hourly, language });
        expect(text.title.length).toBeGreaterThan(5);
        expect(text.why.length).toBeGreaterThan(10);
      }
    }
  });

  it('mentions the live numbers for a time shift', () => {
    const shift = swaps.find((x) => x.kind === 'time_shift');
    if (!shift) throw new Error('expected a time shift');
    const p = swapParams(shift, { scenario: s, outdoor, hourly });
    expect(p).toMatchObject({
      name: 'Aarav',
      kind: 'play_active',
      from: h(17),
      to: h(13),
      fromPm: 190,
      toPm: 70,
    });
    expect(swapText(shift, { scenario: s, outdoor, hourly, language: 'en' }).why).toContain(
      '70 vs 190',
    );
  });

  const fake = (kind: SwapKind, overrides: Partial<Swap['impact']> = {}): Swap => ({
    id: kind,
    kind,
    memberIds: ['priya'],
    group: kind,
    effort: 'easy',
    change: { type: 'windows', hours: [18, 19], state: 'sealed' },
    impact: { perMember: [], doseSavedUg: -12, co2SavedKg: -0.5, blockDoseUg: null, ...overrides },
    score: 0,
    tradeOff: true,
  });

  it.each(SWAP_KINDS)('renders %s with negative savings in both languages', (kind) => {
    const p = swapParams(fake(kind), { scenario: s, outdoor, hourly });
    expect(SWAP_TEXT_EN[kind](p).why).toMatch(
      /Adds|adds|cleaner|Filters|Splitting|One trip|Air during/,
    );
    expect(SWAP_TEXT_HI[kind](p).title.length).toBeGreaterThan(3);
    expect(SWAP_TEXT_HI[kind](p).why.length).toBeGreaterThan(3);
  });

  it('falls back to neutral words when a block is unknown', () => {
    const p = swapParams(fake('move_indoors'), { scenario: s, outdoor, hourly });
    expect(p.band).toBeNull();
    expect(SWAP_TEXT_EN.move_indoors(p).why).toContain('poor');
    expect(SWAP_TEXT_HI.move_indoors(p).why).toContain('ख़राब');
    expect(SWAP_TEXT_EN.mode_shift({ ...p, mode: null }).title).toContain('trip by');
  });

  it('describes batch and mode changes', () => {
    const batch = evaluate(ctx, {
      id: 'b',
      kind: 'errand_batch',
      memberIds: ['priya'],
      group: 'errands:priya',
      effort: 'some',
      change: { type: 'batch', memberId: 'priya', blockIds: ['e1', 'e2'], start: h(13) },
    });
    expect(swapParams(batch, { scenario: s, outdoor, hourly }).count).toBe(2);
    expect(swapText(batch, { scenario: s, outdoor, hourly, language: 'en' }).why).toContain(
      'One trip instead of 2',
    );
  });
});

describe('tips', () => {
  it('adds mask advice from Very Poor and the under-2 note when relevant', () => {
    expect(tipsFor({ worstBand: 'poor', hasUnderTwo: true })).not.toContain('n95');
    expect(tipsFor({ worstBand: 'severe', hasUnderTwo: false })).toContain('n95');
    expect(tipsFor({ worstBand: 'severe', hasUnderTwo: true })).toContain('no_mask_under_2');
    expect(tipsFor({ worstBand: null, hasUnderTwo: true })).toEqual([
      'exhaust_fan',
      'no_incense',
      'wet_clean',
      'plants',
    ]);
    expect(TIP_TEXT.hi.plants).toContain('PM2.5');
  });
});
