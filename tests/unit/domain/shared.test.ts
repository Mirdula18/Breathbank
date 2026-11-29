import { describe, expect, it } from 'vitest';
import { at, times } from '@/domain/shared/arrays';
import { err, ok } from '@/domain/shared/result';
import { formatClock, formatHour, minutesOfDay, parseHhmm, toHhmm } from '@/domain/shared/time';
import { clamp, cfmToM3h, m3hToCfm, meanOf, round } from '@/domain/shared/units';

describe('result', () => {
  it('wraps values and errors', () => {
    expect(ok(1)).toEqual({ ok: true, value: 1 });
    expect(err('x')).toEqual({ ok: false, error: 'x' });
  });
});

describe('arrays', () => {
  it('reads in-range items and throws out of range', () => {
    expect(at([1, 2], 1)).toBe(2);
    expect(() => at([1], 3)).toThrow(RangeError);
  });
  it('builds arrays', () => {
    expect(times(3, (i) => i * 2)).toEqual([0, 2, 4]);
  });
});

describe('units', () => {
  it('converts CFM and m³/h both ways', () => {
    expect(cfmToM3h(100)).toBeCloseTo(169.9);
    expect(m3hToCfm(169.9)).toBeCloseTo(100);
  });
  it('rounds, clamps and averages', () => {
    expect(round(1.256, 2)).toBeCloseTo(1.26, 6);
    expect(round(2.5)).toBe(3);
    expect(clamp(5, 0, 3)).toBe(3);
    expect(clamp(-1, 0, 3)).toBe(0);
    expect(meanOf([1, null, 3])).toBe(2);
    expect(meanOf([null])).toBeNull();
  });
});

describe('time', () => {
  it('parses and formats HH:MM', () => {
    expect(parseHhmm('08:30')).toBe(510);
    expect(parseHhmm(' 23:59 ')).toBe(1439);
    expect(parseHhmm('24:00')).toBeNull();
    expect(parseHhmm('8:30')).toBeNull();
    expect(toHhmm(510)).toBe('08:30');
    expect(toHhmm(1440)).toBe('24:00');
  });
  it('formats hours and clock times', () => {
    expect(formatHour(0)).toBe('midnight');
    expect(formatHour(24)).toBe('midnight');
    expect(formatHour(12)).toBe('12 pm');
    expect(formatHour(5)).toBe('5 am');
    expect(formatHour(17)).toBe('5 pm');
    expect(formatClock(17 * 60)).toBe('5 pm');
    expect(formatClock(17 * 60 + 30)).toBe('5:30 pm');
    expect(formatClock(9 * 60 + 5)).toBe('9:05 am');
    expect(formatClock(12 * 60 + 15)).toBe('12:15 pm');
    expect(formatClock(15)).toBe('12:15 am');
  });
  it('reads minutes of day from a date', () => {
    expect(minutesOfDay(new Date(2026, 10, 29, 13, 45))).toBe(825);
  });
});
