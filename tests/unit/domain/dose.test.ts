import { describe, expect, it } from 'vitest';
import { blockDose, memberDose, WHO_24H_PM25 } from '@/domain/dose/dose';
import { inhalationRate } from '@/domain/dose/inhalationRates';
import {
  BUILDING_FACTOR,
  concentrationFor,
  TRANSIT_FACTOR,
  type Environment,
} from '@/domain/dose/microenvironment';
import { hourShares } from '@/domain/dose/slots';
import { AGE_BANDS, INTENSITIES } from '@/domain/household/types';
import { block, flat, h, member } from '../../helpers/scenario';

const env = (
  outdoor: number | null,
  homeValue: number | null = outdoor,
  buildingFiltered = false,
): Environment => ({
  outdoor: flat(outdoor),
  home: flat(homeValue),
  buildingFiltered,
});

describe('inhalation rates (EPA EFH Table 6-2)', () => {
  it('has a positive rate for every age band and intensity, rising with intensity', () => {
    for (const age of AGE_BANDS) {
      const rates = INTENSITIES.slice(1).map((i) => inhalationRate(age, i));
      expect(rates.every((r) => r > 0)).toBe(true);
      expect([...rates].sort((a, b) => a - b)).toEqual(rates);
    }
  });
  it('matches published values', () => {
    expect(inhalationRate('child_3_5', 'high')).toBeCloseTo(3.7e-2, 6);
    expect(inhalationRate('senior_71_plus', 'sleep')).toBeCloseTo(5.3e-3, 6);
  });
});

describe('hourShares', () => {
  it('splits blocks across clock hours', () => {
    expect(hourShares({ start: h(6, 30), end: h(8, 15) })).toEqual([
      { hour: 6, minutes: 30 },
      { hour: 7, minutes: 60 },
      { hour: 8, minutes: 15 },
    ]);
  });
});

describe('microenvironments', () => {
  it('resolves each place', () => {
    const e = env(100, 40);
    expect(concentrationFor(block({ kind: 'walk', start: 0, end: 60 }), e, 0)).toBe(100);
    expect(concentrationFor(block({ kind: 'home', start: 0, end: 60 }), e, 0)).toBe(40);
    expect(
      concentrationFor(block({ kind: 'ride', start: 0, end: 60, mode: 'metro' }), e, 0),
    ).toBeCloseTo(100 * TRANSIT_FACTOR.metro);
    expect(concentrationFor(block({ kind: 'ride', start: 0, end: 60 }), e, 0)).toBe(100);
    expect(concentrationFor(block({ kind: 'office', start: 0, end: 60 }), e, 0)).toBeCloseTo(
      100 * BUILDING_FACTOR.unfiltered,
    );
    expect(
      concentrationFor(block({ kind: 'office', start: 0, end: 60 }), env(100, 40, true), 0),
    ).toBeCloseTo(35);
    expect(concentrationFor(block({ kind: 'office', start: 0, end: 60 }), env(null), 0)).toBeNull();
  });
  it('returns null outside the series', () => {
    expect(
      concentrationFor(
        block({ kind: 'walk', start: 0, end: 60 }),
        { outdoor: [], home: [], buildingFiltered: false },
        3,
      ),
    ).toBeNull();
  });
});

describe('dose', () => {
  const adult = member();
  it('multiplies concentration, rate and minutes', () => {
    const walk = block({ kind: 'walk', start: h(7), end: h(8) });
    const d = blockDose({ block: walk, member: adult, env: env(100) });
    expect(d.doseUg).toBeCloseTo(100 * inhalationRate('adult_21_40', 'light') * 60);
    expect(d.whoUg).toBeCloseTo(WHO_24H_PM25 * inhalationRate('adult_21_40', 'light') * 60);
    expect(d.partial).toBe(false);
  });

  it('gives a WHO-day multiple of 1 at the guideline and 2 at double', () => {
    expect(memberDose(adult, env(15)).multiple).toBeCloseTo(1);
    expect(memberDose(adult, env(30)).multiple).toBeCloseTo(2);
  });

  it('skips unknown hours and marks the day partial', () => {
    const outdoor = flat(50);
    outdoor[3] = null;
    const result = memberDose(adult, { outdoor, home: outdoor, buildingFiltered: false });
    expect(result.partial).toBe(true);
    expect(result.multiple).toBeCloseTo(50 / 15);
  });

  it('returns zero multiple when nothing is known', () => {
    expect(memberDose(adult, env(null)).multiple).toBe(0);
  });
});
