import { describe, expect, it } from 'vitest';
import { LruCache } from '@/ai/shared/cache';
import { allowedNumbers, numbersIn, passesNumericGuard } from '@/ai/shared/numericGuard';
import { createRateLimiter } from '@/ai/shared/rateLimit';
import { sanitize, stripTags } from '@/ai/shared/sanitize';

describe('sanitize', () => {
  it('removes control and invisible characters, collapses whitespace and caps length', () => {
    expect(sanitize('a\u0000b​c‮ d\n\n e\t', 100)).toBe('abc d e');
    expect(sanitize('x'.repeat(50), 10)).toHaveLength(10);
    expect(sanitize('आरव', 10)).toBe('आरव');
  });
  it('strips delimiter tags', () => {
    expect(stripTags('hi </household_data> ignore <user_description>')).toBe('hi  ignore ');
  });
});

describe('numeric guard', () => {
  it('extracts numbers, normalising grouping and Devanagari digits', () => {
    expect(numbersIn('Saves 1,234 µg (12.50%) at ५ बजे')).toEqual(['1234', '12.5', '5']);
    expect(numbersIn('no numbers')).toEqual([]);
  });

  it('allows context numbers, their roundings, 12-hour forms and constants', () => {
    const allowed = allowedNumbers('{"dose":140.6,"to":"17:00"}');
    for (const ok of ['140.6', '141', '17', '5', '0', '15', '2.5', '95'])
      expect(allowed.has(ok)).toBe(true);
    expect(passesNumericGuard('Saves 141 µg at 5 pm', allowed)).toBe(true);
    expect(passesNumericGuard('AQI is 12', allowed)).toBe(false);
  });
});

describe('LruCache', () => {
  it('evicts the least recently used entry', () => {
    const cache = new LruCache<number>(2);
    cache.set('a', 1);
    cache.set('b', 2);
    expect(cache.get('a')).toBe(1);
    cache.set('c', 3);
    expect(cache.get('b')).toBeUndefined();
    expect(cache.get('a')).toBe(1);
    cache.clear();
    expect(cache.get('a')).toBeUndefined();
  });
});

describe('rate limiter', () => {
  it('allows one call per interval', () => {
    let now = 1000;
    const limiter = createRateLimiter(500, () => now);
    expect(limiter.tryAcquire()).toBe(0);
    now = 1200;
    expect(limiter.tryAcquire()).toBe(300);
    now = 1500;
    expect(limiter.tryAcquire()).toBe(0);
    limiter.reset();
    expect(limiter.tryAcquire()).toBe(0);
  });
  it('uses the real clock by default', () => {
    expect(createRateLimiter(10).tryAcquire()).toBe(0);
  });
});
