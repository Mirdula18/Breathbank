import { vi, type Mock } from 'vitest';

export const jsonResponse = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

type FetchInput = RequestInfo | URL;

const urlOf = (input: FetchInput): string => {
  if (typeof input === 'string') return input;
  return input instanceof URL ? input.href : input.url;
};

/** Stubs global fetch with a handler keyed by URL; returns the mock. */
export const stubFetch = (
  handler: (url: string) => Response | Promise<Response>,
): Mock<(input: FetchInput) => Promise<Response>> => {
  const fn = vi.fn((input: FetchInput) => Promise.resolve(handler(urlOf(input))));
  vi.stubGlobal('fetch', fn);
  return fn;
};

/** The URL of the n-th fetch call. */
export const calledUrl = (fn: Mock<(input: FetchInput) => Promise<Response>>, n = 0): URL => {
  const input = fn.mock.calls[n]?.[0];
  if (input === undefined) throw new Error(`fetch call ${String(n)} not made`);
  return new URL(urlOf(input));
};
