import { describe, expect, it } from 'vitest';
import { HouseholdSchema, HomeSchema } from '@/domain/household/schema';
import { isSensitive } from '@/domain/household/sensitivity';
import { defaultIntensity, defaultPlace, isOutdoorKind } from '@/domain/routine/activityDefaults';
import { fillGaps } from '@/domain/routine/fillGaps';
import { makeBlock, withMode } from '@/domain/routine/makeBlock';
import { hasOverlap, isFree, validateBlocks } from '@/domain/routine/validate';
import { block, h, home, member } from '../../helpers/scenario';

describe('activity defaults', () => {
  it('derives place and intensity from kind and mode', () => {
    expect(defaultPlace('office')).toBe('indoor_other');
    expect(defaultIntensity('sport')).toBe('high');
    expect(defaultIntensity('ride', 'cycle')).toBe('moderate');
    expect(defaultIntensity('ride', 'metro')).toBe('sedentary');
    expect(defaultIntensity('ride')).toBe('sedentary');
    expect(isOutdoorKind('walk')).toBe(true);
    expect(isOutdoorKind('office')).toBe(false);
  });

  it('makes blocks and switches modes', () => {
    const ride = makeBlock({
      id: 'r',
      kind: 'ride',
      start: 0,
      end: 30,
      mode: 'car_petrol',
      distanceKm: 5,
    });
    expect(ride).toMatchObject({ place: 'transit', intensity: 'sedentary' });
    expect(withMode(ride, 'walk')).toMatchObject({ mode: 'walk', intensity: 'light' });
  });
});

describe('fillGaps', () => {
  it('fills an empty day with sleep, home and sleep', () => {
    const day = fillGaps([]);
    expect(day.map((b) => [b.kind, b.start, b.end])).toEqual([
      ['sleep', 0, h(6)],
      ['home', h(6), h(22)],
      ['sleep', h(22), h(24)],
    ]);
  });

  it('keeps explicit blocks and fills around them', () => {
    const walk = block({ kind: 'walk', start: h(6, 30), end: h(7, 15) });
    const day = fillGaps([walk]);
    expect(day.map((b) => b.id)).toEqual(['gap-0', 'gap-360', walk.id, 'gap-435', 'gap-1320']);
    expect(day.reduce((sum, b) => sum + (b.end - b.start), 0)).toBe(1440);
  });

  it('copes with a block that runs to midnight', () => {
    const late = block({ kind: 'home', start: h(20), end: h(24) });
    expect(fillGaps([late]).at(-1)).toBe(late);
  });
});

describe('validation', () => {
  const a = block({ id: 'a', kind: 'walk', start: h(7), end: h(8) });
  const b = block({ id: 'b', kind: 'office', start: h(7, 30), end: h(17) });
  it('detects overlaps and bad times', () => {
    expect(hasOverlap([a, b])).toBe(true);
    expect(validateBlocks([a, b])).toEqual({ ok: false, error: 'overlap' });
    expect(validateBlocks([{ ...a, end: a.start }])).toEqual({ ok: false, error: 'bad-time' });
    expect(validateBlocks([a])).toEqual({ ok: true, value: [a] });
  });
  it('checks free slots, ignoring given ids', () => {
    expect(isFree([a], { start: h(8), end: h(9) })).toBe(true);
    expect(isFree([a], { start: h(7, 30), end: h(9) })).toBe(false);
    expect(isFree([a], { start: h(7, 30), end: h(9) }, ['a'])).toBe(true);
    expect(isFree([], { start: h(23), end: h(25) })).toBe(false);
    expect(isFree([], { start: -10, end: 5 })).toBe(false);
  });
});

describe('sensitivity and schemas', () => {
  it('flags children, seniors and conditions', () => {
    expect(isSensitive(member({ ageBand: 'child_3_5' }))).toBe(true);
    expect(isSensitive(member({ ageBand: 'senior_71_plus' }))).toBe(true);
    expect(isSensitive(member({ sensitivities: ['asthma'] }))).toBe(true);
    expect(isSensitive(member())).toBe(false);
  });
  it('validates households and homes', () => {
    expect(
      HouseholdSchema.safeParse({
        members: [member({ blocks: [block({ kind: 'walk', start: 0, end: 30 })] })],
      }).success,
    ).toBe(true);
    expect(HouseholdSchema.safeParse({ members: [] }).success).toBe(false);
    expect(
      HouseholdSchema.safeParse({
        members: [member({ blocks: [{ ...block({ kind: 'walk', start: 30, end: 30 }) }] })],
      }).success,
    ).toBe(false);
    expect(HomeSchema.safeParse(home()).success).toBe(true);
    expect(HomeSchema.safeParse(home({ areaM2: 1 })).success).toBe(false);
  });
});
