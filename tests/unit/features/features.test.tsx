import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ErrorBoundary } from '@/app/ErrorBoundary';
import type { Swap } from '@/domain/swaps/types';
import { buildPlan } from '@/features/plan/buildPlan';
import { buildExplainContext } from '@/features/swaps/explainContext';
import { inIndia, nearest } from '@/features/location/geo';
import { buildIcs, calendarItems } from '@/features/summary/ics';
import { SummaryActions } from '@/features/summary/SummaryActions';
import { summaryText } from '@/features/summary/summaryText';
import { toAirQualityData } from '@/services/openMeteo/airQuality';
import { AirQualityResponseSchema } from '@/services/openMeteo/schemas';
import { useHouseholdStore } from '@/stores/household';
import { useSwapStore } from '@/stores/swaps';
import { pathFor } from '@/ui/linePath';
import aqRaw from '../../fixtures/aq-delhi-winter.synthetic.json';
import { retime } from '../../helpers/liveFixtures';
import { block, h, member, scenario } from '../../helpers/scenario';

afterEach(() => {
  vi.unstubAllGlobals();
});

const now = new Date(2026, 10, 29, 9, 0);
const air = toAirQualityData(AirQualityResponseSchema.parse(retime(aqRaw, now)));
const park = block({
  id: 'park',
  kind: 'play_active',
  start: h(17),
  end: h(18),
  flex: { earliest: h(11), latest: h(18) },
});
const s = scenario([member({ id: 'kid', nickname: 'Kid', ageBand: 'child_3_5', blocks: [park] })], {
  purifierCadrM3h: 200,
});

describe('buildPlan', () => {
  it('builds today with AQI, cleanest hours and swaps, and tomorrow without a current hour', () => {
    const today = buildPlan({
      air,
      weather: null,
      scenario: s,
      now,
      tomorrow: false,
      accepted: [],
    });
    expect(today.aqi?.band).toBeDefined();
    expect(today.currentHour).toBe(9);
    expect(today.stillUntilHour).toBeNull();
    expect(today.swaps.length).toBeGreaterThan(0);
    const first = today.swaps[0]!;
    const withSwap = buildPlan({
      air,
      weather: null,
      scenario: s,
      now,
      tomorrow: false,
      accepted: [first.id, 'gone'],
    });
    expect(withSwap.accepted).toHaveLength(1);
    expect(withSwap.ledger.totals.doseUg).toBeLessThan(today.ledger.totals.doseUg);
    const tomorrow = buildPlan({
      air,
      weather: null,
      scenario: s,
      now,
      tomorrow: true,
      accepted: [],
    });
    expect(tomorrow.currentHour).toBeNull();
    expect(tomorrow.nowMinute).toBe(0);
  });

  it('copes with a forecast that does not cover now', () => {
    const plan = buildPlan({
      air,
      weather: null,
      scenario: s,
      now: new Date(2030, 0, 1, 9),
      tomorrow: false,
      accepted: [],
    });
    expect(plan.aqi).toBeNull();
    expect(plan.pm25Now).toBeNull();
    expect(plan.worstBand).toBeNull();
  });

  it('feeds a context to Gemini with only rounded numbers', () => {
    const plan = buildPlan({ air, weather: null, scenario: s, now, tomorrow: false, accepted: [] });
    const ctx = buildExplainContext({ plan, place: 'Delhi', language: 'hi', texts: new Map() });
    expect(ctx.members[0]).toMatchObject({ nickname: 'Kid', sensitive: true });
    expect(ctx.swaps[0]?.title).toBe(ctx.swaps[0]?.kind);
    const empty = buildExplainContext({
      plan: { ...plan, aqi: null, pm25Now: null, stillUntilHour: 3 },
      place: 'X',
      language: 'en',
      texts: new Map(),
    });
    expect(empty.air).toMatchObject({
      aqi: null,
      band: 'unknown',
      pm25Now: null,
      stillAirUntil: '03:00',
    });
  });
});

describe('calendar export', () => {
  const swap = (change: Swap['change']): { swap: Swap; title: string } => ({
    title: 'Do it; now, please',
    swap: {
      id: 'x',
      kind: 'time_shift',
      memberIds: [],
      group: 'g',
      effort: 'easy',
      change,
      score: 0,
      tradeOff: false,
      impact: { perMember: [], doseSavedUg: 1, co2SavedKg: 0, blockDoseUg: null },
    },
  });

  it('turns time-bound swaps into events', () => {
    const items = calendarItems(
      [
        swap({ type: 'move', memberId: 'kid', blockId: 'park', start: h(13) }),
        swap({ type: 'move', memberId: 'kid', blockId: 'missing', start: h(9) }),
        swap({ type: 'batch', memberId: 'kid', blockIds: [], start: h(14) }),
        swap({ type: 'windows', hours: [18, 19, 21], state: 'sealed' }),
        swap({ type: 'occupants', memberId: 'kid', blockId: 'park', occupants: 2 }),
      ],
      s,
    );
    expect(items.map((i) => [i.start, i.end])).toEqual([
      [h(13), h(14)],
      [h(9), h(10)],
      [h(14), h(15)],
      [h(18), h(20)],
      [h(21), h(22)],
    ]);
    const ics = buildIcs(items, '2026-11-29');
    expect(ics).toContain('DTSTART;TZID=Asia/Kolkata:20261129T130000');
    expect(ics).toContain(String.raw`SUMMARY:Do it\; now\, please`);
    expect(ics.split('BEGIN:VEVENT')).toHaveLength(6);
  });

  it('writes a plain summary', () => {
    const plan = buildPlan({ air, weather: null, scenario: s, now, tomorrow: false, accepted: [] });
    expect(
      summaryText({
        place: 'Delhi',
        date: plan.date,
        before: plan.base,
        after: plan.ledger,
        titles: ['A'],
      }),
    ).toContain('• A');
  });

  it('shares when the Web Share API exists', async () => {
    const share = vi.fn(() => Promise.reject(new Error('cancelled')));
    Object.defineProperty(navigator, 'share', { value: share, configurable: true });
    render(<SummaryActions text="hi" ics={null} date="2026-11-29" />);
    await userEvent.click(screen.getByRole('button', { name: 'Share' }));
    expect(share).toHaveBeenCalledWith({ title: 'Breathbank', text: 'hi' });
    expect(screen.queryByRole('button', { name: /calendar/ })).toBeNull();
  });
});

describe('small helpers', () => {
  it('checks India bounds and nearest places', () => {
    expect(inIndia(28.6, 77.2)).toBe(true);
    expect(inIndia(51.5, -0.1)).toBe(false);
    expect(nearest(0, 0, [])).toBeNull();
  });

  it('draws line paths with gaps', () => {
    expect(pathFor([1, null, 2], 2)).toMatch(/^M\S+ M\S+$/);
    expect(pathFor([1, 2], 2)).toMatch(/^M\S+ L\S+$/);
    expect(pathFor([5], 5)).toMatch(/^M/);
  });

  it('discards invalid persisted state', async () => {
    localStorage.setItem(
      'breathbank.household',
      JSON.stringify({ state: { members: 'bad' }, version: 1 }),
    );
    await useHouseholdStore.persist.rehydrate();
    expect(useHouseholdStore.getState().members).toEqual([]);
    localStorage.setItem(
      'breathbank.swaps',
      JSON.stringify({ state: { accepted: ['a'] }, version: 1 }),
    );
    await useSwapStore.persist.rehydrate();
    expect(useSwapStore.getState().accepted).toEqual(['a']);
    useSwapStore.getState().toggle('b', true);
    useSwapStore.getState().toggle('a', false);
    expect(useSwapStore.getState().accepted).toEqual(['b']);
  });
});

describe('ErrorBoundary', () => {
  it('contains a render error and recovers', async () => {
    let fail = true;
    const Boom = () => {
      if (fail) throw new Error('boom');
      return <p>fine</p>;
    };
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(
      <ErrorBoundary label="the ledger">
        <Boom />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong in the ledger.');
    fail = false;
    await userEvent.click(screen.getByRole('button', { name: 'Reload this section' }));
    expect(screen.getByText('fine')).toBeInTheDocument();
    spy.mockRestore();
  });
});
