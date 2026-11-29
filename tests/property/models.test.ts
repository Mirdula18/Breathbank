import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { POLLUTANTS } from '@/domain/aqi/constants';
import { subIndex } from '@/domain/aqi/subIndex';
import { memberDose } from '@/domain/dose/dose';
import { AGE_BANDS } from '@/domain/household/types';
import { simulateHome } from '@/domain/homeAir/massBalance';
import { applyChange } from '@/domain/swaps/applyChange';
import { buildLedger } from '@/domain/ledger/buildLedger';
import { hourlyIndex } from '@/domain/aqi/hourlyIndex';
import { generateSwaps } from '@/domain/swaps/generateSwaps';
import { block, h, home, member, scenario } from '../helpers/scenario';

const day = fc.array(fc.double({ min: 0, max: 800, noNaN: true }), {
  minLength: 24,
  maxLength: 24,
});
const windows = fc.array(fc.constantFrom('sealed' as const, 'normal' as const, 'open' as const), {
  minLength: 24,
  maxLength: 24,
});

describe('model invariants', () => {
  it('indoor PM2.5 is never negative', () => {
    fc.assert(
      fc.property(
        day,
        windows,
        fc.double({ min: 0, max: 1500, noNaN: true }),
        (outdoor, w, cadr) => {
          const indoor = simulateHome({
            outdoor,
            home: home({ windows: w, purifierCadrM3h: cadr, purifierOn: w.map(() => true) }),
          });
          return indoor.every((v) => v !== null && v >= 0);
        },
      ),
    );
  });

  it('more purifier CADR never raises indoor PM2.5', () => {
    fc.assert(
      fc.property(
        day,
        fc.double({ min: 0, max: 600, noNaN: true }),
        fc.double({ min: 0, max: 600, noNaN: true }),
        (outdoor, a, b) => {
          const on = Array.from({ length: 24 }, () => true);
          const low = simulateHome({
            outdoor,
            home: home({ purifierCadrM3h: Math.min(a, b), purifierOn: on }),
          });
          const high = simulateHome({
            outdoor,
            home: home({ purifierCadrM3h: Math.max(a, b), purifierOn: on }),
          });
          return high.every((v, i) => (v ?? 0) <= (low[i] ?? 0) + 1e-9);
        },
      ),
    );
  });

  it('dose rises monotonically with outdoor concentration', () => {
    fc.assert(
      fc.property(
        day,
        fc.integer({ min: 0, max: 23 }),
        fc.double({ min: 0, max: 200, noNaN: true }),
        (outdoor, hour, bump) => {
          const m = member({
            blocks: [block({ kind: 'walk', start: h(hour), end: h(hour) + 45 })],
          });
          const higher = outdoor.map((v, i) => (i === hour ? v + bump : v));
          const env = (o: number[]) => ({ outdoor: o, home: o, buildingFiltered: false });
          return memberDose(m, env(higher)).doseUg >= memberDose(m, env(outdoor)).doseUg - 1e-9;
        },
      ),
    );
  });

  it('WHO-day multiple does not depend on age band (same routine, same air)', () => {
    fc.assert(
      fc.property(
        day.filter((d) => d.some((v) => v > 0)),
        fc.constantFrom(...AGE_BANDS),
        (outdoor, age) => {
          const env = { outdoor, home: outdoor, buildingFiltered: false };
          const a = memberDose(member({ ageBand: age }), env).multiple;
          const b = memberDose(member({ ageBand: 'adult_21_40' }), env).multiple;
          return Math.abs(a - b) / Math.max(a, b) < 0.25;
        },
      ),
    );
  });

  it('every sub-index is monotonic in concentration', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...POLLUTANTS),
        fc.double({ min: 0, max: 3000, noNaN: true }),
        fc.double({ min: 0, max: 3000, noNaN: true }),
        (p, a, b) => subIndex(p, Math.min(a, b)) <= subIndex(p, Math.max(a, b)),
      ),
    );
  });

  it('a kept time shift never increases the moved member’s dose', () => {
    fc.assert(
      fc.property(day, (outdoor) => {
        const park = block({
          id: 'p',
          kind: 'play_active',
          start: h(17),
          end: h(18),
          flex: { earliest: h(9), latest: h(19) },
        });
        const s = scenario([member({ blocks: [park] })]);
        const base = buildLedger({ scenario: s, outdoor });
        const swaps = generateSwaps({
          scenario: s,
          outdoor,
          hourly: hourlyIndex(outdoor),
          base,
          nowMinute: 0,
        });
        return swaps
          .filter((x) => x.kind === 'time_shift')
          .every((x) => {
            const after = buildLedger({ scenario: applyChange(s, x.change), outdoor });
            return (
              (after.members[0]?.dose.doseUg ?? 0) <= (base.members[0]?.dose.doseUg ?? 0) + 1e-6
            );
          });
      }),
      { numRuns: 60 },
    );
  });
});

describe('sanity', () => {
  it('uses the helpers consistently', () => {
    expect(scenario([member()]).household.members).toHaveLength(1);
  });
});
