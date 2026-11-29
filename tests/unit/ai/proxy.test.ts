import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { jsonResponse } from '../../helpers/fetch';

const generateJson = vi.fn<() => Promise<unknown>>();
vi.mock('@/services/gemini/client', () => ({ generateJson }));

const { fetchAiStatus, generateViaProxy } = await import('@/services/gemini/proxy');
const { runExplainSwaps, resetExplainState } = await import('@/ai/explainSwaps/run');
const { runParseRoutine } = await import('@/ai/parseRoutine/run');

type ProxyFetch = Mock<(url: string, init?: RequestInit) => Promise<Response>>;

const stub = (respond: () => Response | Promise<Response>): ProxyFetch => {
  const fn: ProxyFetch = vi.fn(() => Promise.resolve(respond()));
  vi.stubGlobal('fetch', fn);
  return fn;
};

const sentBody = (fn: ProxyFetch): Record<string, unknown> => {
  const body = fn.mock.calls[0]?.[1]?.body;
  return JSON.parse(typeof body === 'string' ? body : 'null') as Record<string, unknown>;
};

const SERVER = { mode: 'server' } as const;
const context = {
  language: 'en' as const,
  place: 'Delhi',
  air: {
    aqi: 300,
    band: 'poor',
    dominant: 'pm25',
    pm25Now: 110,
    cleanestHours: [],
    stillAirUntil: null,
  },
  members: [],
  swaps: [],
};

beforeEach(() => {
  resetExplainState();
  generateJson.mockReset();
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('fetchAiStatus', () => {
  it('reads the server status', async () => {
    const fn = stub(() => jsonResponse({ enabled: true, model: 'gemini-3.5-flash-lite' }));
    expect(await fetchAiStatus(new AbortController().signal)).toEqual({ enabled: true });
    expect(fn.mock.calls[0]?.[0]).toBe('/api/gemini/status');
  });

  it.each([
    ['a 404', () => jsonResponse({}, 404)],
    ['an HTML page (plain vite dev)', () => new Response('<!doctype html>')],
    ['a malformed body', () => jsonResponse({ enabled: 'yes' })],
    ['a network failure', () => Promise.reject(new TypeError('offline'))],
  ])('treats %s as "no server AI"', async (_label, respond) => {
    stub(respond);
    expect(await fetchAiStatus()).toEqual({ enabled: false });
  });
});

describe('generateViaProxy', () => {
  it('posts data only and returns the result', async () => {
    const fn = stub(() => jsonResponse({ result: { a: 1 } }));
    const result = await generateViaProxy({ task: 'routine', body: { description: 'x' } });
    expect(result).toEqual({ ok: true, value: { a: 1 } });
    expect(fn.mock.calls[0]?.[0]).toBe('/api/gemini/routine');
    expect(fn.mock.calls[0]?.[1]?.method).toBe('POST');
    expect(sentBody(fn)).toEqual({ description: 'x' });
  });

  it.each([
    [401, 'rejected'],
    [403, 'rejected'],
    [503, 'rejected'],
    [429, 'rate-limited'],
    [500, 'network'],
    [502, 'network'],
  ])('maps HTTP %d to %s', async (status, kind) => {
    stub(() => jsonResponse({ error: 'x' }, status));
    expect(await generateViaProxy({ task: 'explain', body: {} })).toEqual({
      ok: false,
      error: { kind },
    });
  });

  it('reports a malformed envelope, aborts and network failures', async () => {
    stub(() => jsonResponse({ nope: true }));
    expect(await generateViaProxy({ task: 'explain', body: {} })).toEqual({
      ok: false,
      error: { kind: 'bad-json' },
    });
    const controller = new AbortController();
    controller.abort();
    stub(() => Promise.reject(new DOMException('aborted', 'AbortError')));
    expect(
      await generateViaProxy({ task: 'explain', body: {}, signal: controller.signal }),
    ).toEqual({
      ok: false,
      error: { kind: 'aborted' },
    });
    expect(
      await generateViaProxy({ task: 'explain', body: {}, signal: new AbortController().signal }),
    ).toEqual({ ok: false, error: { kind: 'network' } });
  });
});

describe('AI tasks in server mode', () => {
  it('sends the cleaned context and model, never a prompt, and still guards the answer', async () => {
    const fn = stub(() =>
      jsonResponse({ result: { headline: 'AQI is 999 today.', members: [], swaps: [] } }),
    );
    const result = await runExplainSwaps({ auth: SERVER, model: 'gemini-3.8-flash', context });
    expect(Object.keys(sentBody(fn)).sort((a, b) => a.localeCompare(b))).toEqual([
      'context',
      'model',
    ]);
    expect(sentBody(fn)).toMatchObject({ model: 'gemini-3.8-flash', context: { place: 'Delhi' } });
    expect(result.ok && result.value.headline).toBeNull();
    expect(generateJson).not.toHaveBeenCalled();
  });

  it('keeps server and own-key answers in separate cache entries', async () => {
    stub(() => jsonResponse({ result: { headline: 'Air is poor.', members: [], swaps: [] } }));
    await runExplainSwaps({ auth: SERVER, model: 'gemini-3.5-flash-lite', context });
    const own = await runExplainSwaps({
      auth: { mode: 'key', apiKey: 'k' },
      model: 'gemini-3.5-flash-lite',
      context,
    });
    expect(!own.ok && own.error.kind).toBe('cooldown');
  });

  it('sends the sanitised description for routines', async () => {
    const fn = stub(() => jsonResponse({ result: { members: [], blocks: [], unparsed: [] } }));
    const result = await runParseRoutine({
      auth: SERVER,
      model: 'gemini-3.5-flash-lite',
      description: 'walk\u0000 at <b>6</b>',
      signal: new AbortController().signal,
    });
    expect(result.ok).toBe(true);
    expect(sentBody(fn)).toEqual({ description: 'walk at 6', model: 'gemini-3.5-flash-lite' });
  });
});
