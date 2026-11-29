import { afterEach, describe, expect, it, vi } from 'vitest';
import * as z from 'zod/mini';
import { fetchJson } from '@/services/http';
import { jsonResponse, stubFetch } from '../../helpers/fetch';

const schema = z.object({ a: z.number() });

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('fetchJson', () => {
  it('returns parsed data', async () => {
    stubFetch(() => jsonResponse({ a: 1 }));
    expect(await fetchJson({ url: 'https://x.test', schema })).toEqual({
      ok: true,
      value: { a: 1 },
    });
  });

  it('rejects data that fails the schema without retrying', async () => {
    const fetchFn = stubFetch(() => jsonResponse({ a: 'no' }));
    expect(await fetchJson({ url: 'https://x.test', schema })).toEqual({
      ok: false,
      error: { kind: 'parse' },
    });
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it('does not retry 4xx', async () => {
    const fetchFn = stubFetch(() => jsonResponse({}, 404));
    expect(await fetchJson({ url: 'https://x.test', schema })).toEqual({
      ok: false,
      error: { kind: 'http', status: 404 },
    });
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it('retries 5xx and network errors with backoff, then succeeds', async () => {
    vi.useFakeTimers();
    let calls = 0;
    stubFetch(() => {
      calls += 1;
      if (calls === 1) return jsonResponse({}, 503);
      if (calls === 2) throw new TypeError('offline');
      return jsonResponse({ a: 2 });
    });
    const pending = fetchJson({ url: 'https://x.test', schema });
    await vi.runAllTimersAsync();
    expect(await pending).toEqual({ ok: true, value: { a: 2 } });
    expect(calls).toBe(3);
  });

  it('classifies timeouts and aborts', async () => {
    stubFetch(() => {
      throw new DOMException('t', 'TimeoutError');
    });
    expect(await fetchJson({ url: 'https://x.test', schema, retries: 0 })).toEqual({
      ok: false,
      error: { kind: 'timeout' },
    });
    const controller = new AbortController();
    controller.abort();
    stubFetch(() => {
      throw new DOMException('a', 'AbortError');
    });
    expect(await fetchJson({ url: 'https://x.test', schema, signal: controller.signal })).toEqual({
      ok: false,
      error: { kind: 'aborted' },
    });
  });
});
