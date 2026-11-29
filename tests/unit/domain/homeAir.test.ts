import { describe, expect, it } from 'vitest';
import { AIR_EXCHANGE_PER_H, DEPOSITION_PER_H, PENETRATION } from '@/domain/homeAir/constants';
import { simulateHome, steadyState, stepHour } from '@/domain/homeAir/massBalance';
import { purifierCheck } from '@/domain/homeAir/purifierSizing';
import { flat, home } from '../../helpers/scenario';

describe('mass balance', () => {
  it('converges to the analytic steady state under constant conditions', () => {
    const indoor = simulateHome({ outdoor: flat(200), home: home() });
    const expected =
      (PENETRATION * AIR_EXCHANGE_PER_H.normal * 200) /
      (AIR_EXCHANGE_PER_H.normal + DEPOSITION_PER_H);
    expect(indoor[23]).toBeCloseTo(expected, 1);
    expect(Math.abs((indoor[0] ?? 0) - expected) / expected).toBeLessThan(0.005);
  });

  it('lowers indoor PM2.5 when a purifier runs', () => {
    const off = simulateHome({ outdoor: flat(200), home: home({ purifierCadrM3h: 300 }) });
    const on = simulateHome({
      outdoor: flat(200),
      home: home({ purifierCadrM3h: 300, purifierOn: flat(1).map(() => true) }),
    });
    expect(on[12] ?? 0).toBeLessThan((off[12] ?? 0) / 2);
  });

  it('stays stable with very high loss rates', () => {
    const p = { outdoor: 300, exchange: 4, cleanRate: 40 };
    const { end, mean } = stepHour(0, p);
    expect(end).toBeGreaterThanOrEqual(0);
    expect(end).toBeLessThanOrEqual(steadyState(p) + 1e-9);
    expect(mean).toBeGreaterThanOrEqual(0);
  });

  it('returns null for unknown hours and carries the level over them', () => {
    const outdoor = flat(100);
    outdoor[5] = null;
    const indoor = simulateHome({ outdoor, home: home() });
    expect(indoor[5]).toBeNull();
    expect(indoor[6]).toBeCloseTo(indoor[4] ?? 0, 3);
  });
});

describe('purifier sizing (2/3 rule)', () => {
  it('needs ≥ 143.5 CFM for a 20 m² room', () => {
    const check = purifierCheck({ areaM2: 20, ceilingM: 3, purifierCadrM3h: 340 });
    expect(check.requiredCfm).toBeCloseTo(143.52, 1);
    expect(check.ratedCfm).toBeCloseTo(200.1, 1);
    expect(check.passes).toBe(true);
    expect(check.shortByCfm).toBe(0);
    expect(check.ach).toBeCloseTo(340 / 60);
  });
  it('reports the shortfall and no purifier', () => {
    const none = purifierCheck({ areaM2: 14, ceilingM: 3, purifierCadrM3h: 0 });
    expect(none.hasPurifier).toBe(false);
    expect(none.passes).toBe(false);
    expect(none.shortByCfm).toBeCloseTo(none.requiredCfm);
  });
});
