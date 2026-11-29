import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const generateJson =
  vi.fn<(req: { apiKey: string; model: string; user: string }) => Promise<unknown>>();
vi.mock('@/services/gemini/client', () => ({ generateJson }));

const { runExplainSwaps, resetExplainState } = await import('@/ai/explainSwaps/run');
const { runParseRoutine } = await import('@/ai/parseRoutine/run');

const KEY = { mode: 'key', apiKey: 'k' } as const;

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
  vi.useRealTimers();
});

describe('AI task pipeline', () => {
  it('calls the model once, then serves the cache', async () => {
    generateJson.mockResolvedValue({
      ok: true,
      value: { headline: 'Air is poor.', members: [], swaps: [] },
    });
    const input = {
      auth: KEY,
      model: 'gemini-3.5-flash-lite' as const,
      context,
      signal: new AbortController().signal,
    };
    const first = await runExplainSwaps(input);
    const second = await runExplainSwaps(input);
    expect(first.ok && first.value.headline).toBe('Air is poor.');
    expect(second).toEqual(first);
    expect(generateJson).toHaveBeenCalledTimes(1);
    expect(generateJson.mock.calls[0]?.[0]).toMatchObject({
      apiKey: 'k',
      model: 'gemini-3.5-flash-lite',
    });
  });

  it('enforces a cooldown between uncached calls', async () => {
    generateJson.mockResolvedValue({ ok: true, value: { headline: 'A', members: [], swaps: [] } });
    await runExplainSwaps({ auth: KEY, model: 'gemini-3.5-flash-lite', context });
    const blocked = await runExplainSwaps({
      auth: KEY,
      model: 'gemini-3.5-flash-lite',
      context: { ...context, place: 'Mumbai' },
    });
    expect(blocked.ok).toBe(false);
    expect(!blocked.ok && blocked.error.kind).toBe('cooldown');
  });

  it('passes model errors through and does not cache guard failures', async () => {
    generateJson.mockResolvedValueOnce({ ok: false, error: { kind: 'rate-limited' } });
    expect(await runExplainSwaps({ auth: KEY, model: 'gemini-3.5-flash-lite', context })).toEqual({
      ok: false,
      error: { kind: 'rate-limited' },
    });
    resetExplainState();
    generateJson.mockResolvedValueOnce({ ok: true, value: { nope: true } });
    expect((await runExplainSwaps({ auth: KEY, model: 'gemini-3.5-flash-lite', context })).ok).toBe(
      false,
    );
  });

  it('parses a routine from sanitised text', async () => {
    generateJson.mockResolvedValue({ ok: true, value: { members: [], blocks: [], unparsed: [] } });
    const result = await runParseRoutine({
      auth: KEY,
      model: 'gemini-3.8-flash',
      description: 'hello\u0000 <user_description>world',
    });
    expect(result.ok).toBe(true);
    expect(generateJson.mock.calls[0]?.[0].user).toBe(
      '<user_description>\nhello world\n</user_description>',
    );
    const again = await runParseRoutine({
      auth: KEY,
      model: 'gemini-3.8-flash',
      description: 'other',
      signal: new AbortController().signal,
    });
    expect(!again.ok && again.error.kind).toBe('cooldown');
  });
});
