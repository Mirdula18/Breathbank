import { describe, expect, it } from 'vitest';
import { daySlice, hourIndex, isoDate } from '@/domain/air/daySeries';
import { stillAirHours, stillUntil } from '@/domain/air/stagnation';

const times = ['2026-11-28T23:00', '2026-11-29T00:00', '2026-11-29T01:00'];

describe('day series', () => {
  it('finds hours and slices a day', () => {
    expect(hourIndex(times, '2026-11-29', 1)).toBe(2);
    expect(hourIndex(times, '2026-11-30', 1)).toBe(-1);
    const slice = daySlice({ times, values: [5, 6, 7], date: '2026-11-29' });
    expect(slice.slice(0, 3)).toEqual([6, 7, null]);
    expect(slice).toHaveLength(24);
    expect(
      daySlice({ times, values: [5, 6, 7], date: '2026-12-01' }).every((v) => v === null),
    ).toBe(true);
  });
  it('formats local dates with offsets', () => {
    expect(isoDate(new Date(2026, 10, 30, 23), 1)).toBe('2026-12-01');
    expect(isoDate(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});

describe('still air', () => {
  it('flags shallow, calm hours and finds when they end', () => {
    const still = stillAirHours({ boundaryLayerM: [100, 100, 900, null], windKmh: [2, 3, 2, 1] });
    expect(still).toEqual([true, true, false, false]);
    expect(stillUntil(still, 0)).toBe(2);
    expect(stillUntil(still, 2)).toBeNull();
    expect(stillUntil([true, true], 0)).toBeNull();
    expect(stillAirHours({ boundaryLayerM: [100], windKmh: [] })).toEqual([false]);
  });
});
