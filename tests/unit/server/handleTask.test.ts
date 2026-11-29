// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { handleTask, type TaskOptions } from '../../../server/handleTask';
import { createIpLimiter } from '../../../server/rateLimit';
import { apiRequest, ENV, SERVER_KEY, SITE, stubGemini } from './support';

const build: TaskOptions['build'] = (body) =>
  typeof body.text === 'string' ? { system: 'sys', user: body.text, jsonSchema: {} } : null;
const ok = { text: 'hi' };

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('handleTask admission', () => {
  it('rejects the wrong method with 405', async () => {
    const response = await handleTask(
      { request: apiRequest('/api/x', null, { method: 'GET' }), env: ENV },
      { build },
    );
    expect(response.status).toBe(405);
    expect(response.headers.get('Allow')).toBe('POST');
  });

  it.each([
    ['a foreign origin', 'https://evil.example'],
    ['no origin header', null],
    ['a malformed origin', 'null'],
  ])('rejects %s with 403', async (_label, origin) => {
    const upstream = stubGemini({});
    const response = await handleTask(
      { request: apiRequest('/api/x', ok, { origin }), env: ENV },
      { build },
    );
    expect(response.status).toBe(403);
    expect(upstream).not.toHaveBeenCalled();
  });

  it('accepts origins listed in ALLOWED_ORIGINS', async () => {
    stubGemini({ fine: true });
    const response = await handleTask(
      {
        request: apiRequest('/api/x', ok, { origin: 'http://localhost:5173' }),
        env: { ...ENV, ALLOWED_ORIGINS: ' https://a.example , http://localhost:5173,' },
      },
      { build },
    );
    expect(response.status).toBe(200);
  });

  it('rate-limits per client IP with Retry-After', async () => {
    stubGemini({ fine: true });
    const options = { build, limiter: createIpLimiter(1, 60_000), now: () => 1_000 };
    const first = await handleTask(
      { request: apiRequest('/x', ok, { ip: '203.0.113.9' }), env: ENV },
      options,
    );
    const second = await handleTask(
      { request: apiRequest('/x', ok, { ip: '203.0.113.9' }), env: ENV },
      options,
    );
    expect(first.status).toBe(200);
    expect(second.status).toBe(429);
    expect(second.headers.get('Retry-After')).toBe('60');
  });

  it('answers 503 not-configured when the secret is missing', async () => {
    const response = await handleTask(
      { request: apiRequest('/api/x', ok), env: { GEMINI_MODEL: 'gemini-3.5-flash-lite' } },
      { build },
    );
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: 'not-configured' });
  });
});

describe('handleTask body', () => {
  it.each([
    { label: 'invalid JSON', body: '{nope', headers: {}, error: 'invalid' },
    {
      label: 'a body over 8 KB',
      body: JSON.stringify({ text: 'x'.repeat(9000) }),
      headers: {},
      error: 'too-large',
    },
    {
      label: 'a declared Content-Length over 8 KB',
      body: '{}',
      headers: { 'Content-Length': '9000' },
      error: 'too-large',
    },
  ])('rejects $label with 400', async ({ body, headers, error }) => {
    const response = await handleTask(
      { request: apiRequest('/api/x', body, { headers }), env: ENV },
      { build },
    );
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error });
  });

  it('uses the configured model when the body names none', async () => {
    const upstream = stubGemini({ fine: true });
    await handleTask(
      { request: apiRequest('/api/x', ok), env: { GEMINI_API_KEY: SERVER_KEY } },
      { build },
    );
    expect(String(upstream.mock.calls[0]?.[0])).toContain('/gemini-3.5-flash-lite:generateContent');
  });
});

describe('handleTask upstream errors', () => {
  it.each([
    [400, 502, 'rejected'],
    [401, 502, 'rejected'],
    [403, 502, 'rejected'],
    [429, 429, 'rate-limited'],
    [500, 502, 'upstream'],
  ])('maps Gemini %d to %d %s without echoing the key', async (upstreamStatus, status, error) => {
    stubGemini(null, upstreamStatus);
    const response = await handleTask({ request: apiRequest('/api/x', ok), env: ENV }, { build });
    const text = await response.text();
    expect(response.status).toBe(status);
    expect(JSON.parse(text)).toEqual({ error });
    expect(text).not.toContain(SERVER_KEY);
  });

  it('maps a network failure or timeout to upstream', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(new Error(`boom ${SERVER_KEY}`))),
    );
    const response = await handleTask({ request: apiRequest('/api/x', ok), env: ENV }, { build });
    const text = await response.text();
    expect(JSON.parse(text)).toEqual({ error: 'upstream' });
    expect(text).not.toContain(SERVER_KEY);
  });

  it.each([
    ['a non-JSON envelope', 'not json'],
    ['an envelope with no candidates', JSON.stringify({ candidates: [] })],
    [
      'a candidate whose text is not JSON',
      JSON.stringify({ candidates: [{ content: { parts: [{ text: '{x' }] } }] }),
    ],
    ['an unexpected envelope shape', JSON.stringify({ promptFeedback: {} })],
  ])('maps %s to bad-json', async (_label, body) => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response(body))),
    );
    const response = await handleTask({ request: apiRequest('/api/x', ok), env: ENV }, { build });
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ error: 'bad-json' });
  });
});

describe('createIpLimiter', () => {
  it('opens a new window after the old one ends and forgets stale clients', () => {
    const limiter = createIpLimiter(2, 1000);
    expect([limiter.check('a', 0), limiter.check('a', 10), limiter.check('a', 20)]).toEqual([
      0, 0, 1,
    ]);
    expect(limiter.check('a', 1000)).toBe(0);
    for (let i = 0; i < 5000; i += 1) limiter.check(`ip-${String(i)}`, 2000);
    expect(limiter.check('fresh', 5000)).toBe(0);
    expect(limiter.check('ip-1', 5000)).toBe(0);
  });

  it('keys requests without CF-Connecting-IP together', async () => {
    stubGemini({ fine: true });
    const options = { build, limiter: createIpLimiter(1, 1000), now: () => 0 };
    const bare = (): Request =>
      new Request(`${SITE}/x`, { method: 'POST', headers: { Origin: SITE }, body: '{"text":"a"}' });
    await handleTask({ request: bare(), env: ENV }, options);
    expect((await handleTask({ request: bare(), env: ENV }, options)).status).toBe(429);
  });
});
