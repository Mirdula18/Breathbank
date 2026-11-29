import { vi, type Mock } from 'vitest';

export const SITE = 'https://breathbank.pages.dev';
export const SERVER_KEY = 'server-held-secret-key-0123456789abcdef';
export const ENV = { GEMINI_API_KEY: SERVER_KEY, GEMINI_MODEL: 'gemini-3.5-flash-lite' };

let ipCounter = 0;
/** A fresh client IP per request builder, so tests never share the module rate limiter. */
export const freshIp = (): string => {
  ipCounter += 1;
  return `198.51.100.${String(ipCounter)}`;
};

interface PostOptions {
  readonly origin?: string | null;
  readonly ip?: string;
  readonly method?: string;
  readonly headers?: Record<string, string>;
}

/** A browser-like request to one of the API routes. */
export const apiRequest = (path: string, body: unknown, options: PostOptions = {}): Request => {
  const origin = options.origin === undefined ? SITE : options.origin;
  const method = options.method ?? 'POST';
  return new Request(`${SITE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'CF-Connecting-IP': options.ip ?? freshIp(),
      ...(origin === null ? {} : { Origin: origin }),
      ...options.headers,
    },
    ...(method === 'GET' ? {} : { body: typeof body === 'string' ? body : JSON.stringify(body) }),
  });
};

type GeminiFetch = Mock<(url: string, init: RequestInit) => Promise<Response>>;

/** Stubs fetch with a Gemini REST reply whose first part's text is `result` as JSON. */
export const stubGemini = (result: unknown, status = 200): GeminiFetch => {
  const body =
    status === 200
      ? JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(result) }] } }] })
      : JSON.stringify({ error: { message: `API key ${SERVER_KEY} not valid` } });
  const fn: GeminiFetch = vi.fn(() => Promise.resolve(new Response(body, { status })));
  vi.stubGlobal('fetch', fn);
  return fn;
};

/** The URL, headers and parsed body of the n-th upstream call. */
export const upstreamCall = (
  fn: GeminiFetch,
  n = 0,
): { url: string; headers: Headers; body: Record<string, unknown> } => {
  const call = fn.mock.calls[n];
  if (!call) throw new Error(`upstream call ${String(n)} not made`);
  const [url, init] = call;
  return {
    url,
    headers: new Headers(init.headers),
    body: JSON.parse(typeof init.body === 'string' ? init.body : 'null') as Record<string, unknown>,
  };
};
