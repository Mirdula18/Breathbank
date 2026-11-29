import { afterEach, describe, expect, it, vi } from 'vitest';

const generateContent =
  vi.fn<(req: { config: Record<string, unknown> }) => Promise<{ text: string | undefined }>>();
vi.mock('@google/genai', () => ({
  GoogleGenAI: class {
    models = { generateContent };
  },
}));

const { generateJson } = await import('@/services/gemini/client');
const keys = await import('@/services/gemini/keyStore');

const request = {
  apiKey: 'k',
  model: 'gemini-3.5-flash-lite' as const,
  system: 's',
  user: 'u',
  jsonSchema: {},
};

afterEach(() => {
  generateContent.mockReset();
  keys.clearKey();
});

describe('generateJson', () => {
  it('sends JSON-mode config and parses the text', async () => {
    generateContent.mockResolvedValue({ text: '{"a":1}' });
    expect(await generateJson(request)).toEqual({ ok: true, value: { a: 1 } });
    expect(generateContent.mock.calls[0]?.[0].config).toMatchObject({
      responseMimeType: 'application/json',
      systemInstruction: 's',
    });
  });

  it('reports empty and malformed output', async () => {
    generateContent.mockResolvedValueOnce({ text: undefined });
    expect(await generateJson(request)).toEqual({ ok: false, error: { kind: 'empty' } });
    generateContent.mockResolvedValueOnce({ text: '{oops' });
    expect(await generateJson(request)).toEqual({ ok: false, error: { kind: 'bad-json' } });
  });

  it.each([
    [401, 'rejected'],
    [403, 'rejected'],
    [429, 'rate-limited'],
    [500, 'network'],
  ])('maps HTTP %d to %s', async (status, kind) => {
    generateContent.mockRejectedValue(Object.assign(new Error('x'), { status }));
    expect(await generateJson({ ...request, signal: new AbortController().signal })).toEqual({
      ok: false,
      error: { kind },
    });
  });

  it('reports aborts and unknown failures', async () => {
    const controller = new AbortController();
    controller.abort();
    generateContent.mockRejectedValue(new Error('aborted'));
    expect(await generateJson({ ...request, signal: controller.signal })).toEqual({
      ok: false,
      error: { kind: 'aborted' },
    });
    generateContent.mockRejectedValue('weird');
    expect(await generateJson(request)).toEqual({ ok: false, error: { kind: 'network' } });
  });
});

describe('key store', () => {
  const key = 'AIzaSyA1234567890abcdefghijklmnopqrstuv';

  it('checks the key format', () => {
    expect(keys.looksLikeKey(key)).toBe(true);
    expect(keys.looksLikeKey('short')).toBe(false);
  });

  it('keeps the key in memory and only remembers it in sessionStorage on request', () => {
    keys.setKey(key, false);
    expect(keys.getKey()).toBe(key);
    expect(sessionStorage.getItem('breathbank.geminiKey')).toBeNull();
    keys.setKey(` ${key} `, true);
    expect(sessionStorage.getItem('breathbank.geminiKey')).toBe(key);
    keys.clearKey();
    expect(keys.getKey()).toBeNull();
    expect(sessionStorage.getItem('breathbank.geminiKey')).toBeNull();
  });

  it('restores a remembered key after a reload', () => {
    sessionStorage.setItem('breathbank.geminiKey', key);
    expect(keys.getKey()).toBe(key);
  });

  it('redacts the key from messages', () => {
    keys.setKey(key, false);
    expect(keys.redactKey(`bad key ${key} here`)).toBe('bad key [redacted] here');
    keys.clearKey();
    expect(keys.redactKey('nothing')).toBe('nothing');
  });

  it('survives storage that throws', () => {
    const spy = vi.spyOn(globalThis, 'sessionStorage', 'get').mockImplementation(() => {
      throw new Error('blocked');
    });
    keys.setKey(key, true);
    expect(keys.getKey()).toBe(key);
    spy.mockRestore();
  });
});
