import { describe, expect, it } from 'vitest';
import { hourlyIndex } from '@/domain/aqi/hourlyIndex';
import { buildLedger } from '@/domain/ledger/buildLedger';
import { maskAdvice } from '@/domain/verdicts/maskAdvice';
import { verdictFor, worstBand } from '@/domain/verdicts/outdoorVerdict';
import { block, flat, h, member, scenario, winterDay } from '../../helpers/scenario';

describe('buildLedger', () => {
  it('computes per-member dose, CO₂ and the biggest block', () => {
    const park = block({ id: 'park', kind: 'play_active', start: h(17), end: h(18) });
    const ride = block({
      id: 'ride',
      kind: 'ride',
      start: h(9),
      end: h(9, 45),
      mode: 'car_petrol',
      distanceKm: 14,
    });
    const ledger = buildLedger({
      scenario: scenario([
        member({ id: 'kid', ageBand: 'child_3_5', blocks: [park] }),
        member({ id: 'mum', blocks: [ride] }),
      ]),
      outdoor: winterDay(),
    });
    expect(ledger.members).toHaveLength(2);
    expect(ledger.members[0]?.biggest?.block.id).toBe('park');
    expect(ledger.members[1]?.co2Kg).toBeCloseTo(1.82);
    expect(ledger.totals.co2Kg).toBeCloseTo(1.82);
    expect(ledger.totals.doseUg).toBeCloseTo(
      (ledger.members[0]?.dose.doseUg ?? 0) + (ledger.members[1]?.dose.doseUg ?? 0),
    );
    expect(ledger.homeIndoor).toHaveLength(24);
  });

  it('has no biggest block when nothing is known', () => {
    const ledger = buildLedger({ scenario: scenario([member()]), outdoor: flat(null) });
    expect(ledger.members[0]?.biggest).toBeNull();
  });
});

describe('verdicts', () => {
  it('follows the advisory table for general and sensitive people', () => {
    expect(verdictFor('good', true)).toBe('go');
    expect(verdictFor('moderate', true)).toBe('go_light');
    expect(verdictFor('poor', false)).toBe('limit');
    expect(verdictFor('poor', true)).toBe('prefer_clean');
    expect(verdictFor('very_poor', false)).toBe('avoid');
    expect(verdictFor('severe', false)).toBe('stay_in');
  });

  it('finds the worst band over a block', () => {
    const hourly = hourlyIndex(winterDay());
    expect(worstBand({ start: h(12), end: h(14) }, hourly)).toBe('moderate');
    expect(worstBand({ start: h(17), end: h(19) }, hourly)).toBe('very_poor');
    expect(worstBand({ start: 0, end: 60 }, [null])).toBeNull();
  });

  it('advises N95 from Very Poor, never for under-2s', () => {
    expect(maskAdvice('poor', 'adult_21_40')).toBe('none');
    expect(maskAdvice('very_poor', 'adult_21_40')).toBe('n95');
    expect(maskAdvice('severe', 'toddler')).toBe('no_mask_under_2');
    expect(maskAdvice('severe', 'infant')).toBe('no_mask_under_2');
  });
});
