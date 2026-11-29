import { err, ok, type Result } from '../src/domain/shared/result';

const DEFAULT_MAX_BYTES = 8192;

/** A JSON response that is never cached and never sniffed. */
export const json = (body: unknown, status = 200, extra: Record<string, string> = {}): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extra,
    },
  });

/** 405 with the allowed method named. */
export const methodNotAllowed = (allow: string): Response =>
  json({ error: 'method-not-allowed' }, 405, { Allow: allow });

type ReadError = 'too-large' | 'invalid';

const declaredTooLarge = (request: Request, maxBytes: number): boolean =>
  Number(request.headers.get('Content-Length') ?? '0') > maxBytes;

const parse = (text: string): Result<unknown, ReadError> => {
  try {
    return ok(JSON.parse(text) as unknown);
  } catch {
    return err('invalid');
  }
};

/** Reads a JSON body of at most `maxBytes` bytes (checked before and after reading). */
export const readJson = async (
  request: Request,
  maxBytes = DEFAULT_MAX_BYTES,
): Promise<Result<unknown, ReadError>> => {
  if (declaredTooLarge(request, maxBytes)) return err('too-large');
  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > maxBytes) return err('too-large');
  return parse(text);
};
