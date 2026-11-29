import type * as z from 'zod/mini';
import { err, ok, type Result } from '@/domain/shared/result';

type HttpErrorKind = 'timeout' | 'network' | 'http' | 'parse' | 'aborted';

export interface HttpError {
  readonly kind: HttpErrorKind;
  readonly status?: number;
}

export interface FetchJsonOptions<T> {
  readonly url: string;
  readonly schema: z.ZodMiniType<T>;
  readonly signal?: AbortSignal;
  readonly timeoutMs?: number;
  readonly retries?: number;
  readonly init?: RequestInit;
}

const DEFAULT_TIMEOUT_MS = 12_000;
const DEFAULT_RETRIES = 2;
const BACKOFF_MS = 400;

const isRetryable = (error: HttpError): boolean =>
  error.kind === 'network' ||
  error.kind === 'timeout' ||
  (error.kind === 'http' && (error.status ?? 0) >= 500);

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

const classify = (cause: unknown, outer?: AbortSignal): HttpError => {
  if (outer?.aborted) return { kind: 'aborted' };
  return cause instanceof DOMException && cause.name === 'TimeoutError'
    ? { kind: 'timeout' }
    : { kind: 'network' };
};

const attempt = async <T>(options: FetchJsonOptions<T>): Promise<Result<T, HttpError>> => {
  const timeout = AbortSignal.timeout(options.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout;
  try {
    const response = await fetch(options.url, { ...options.init, signal });
    if (!response.ok) return err({ kind: 'http', status: response.status });
    const parsed = options.schema.safeParse(await response.json());
    return parsed.success ? ok(parsed.data) : err({ kind: 'parse' });
  } catch (cause) {
    return err(classify(cause, options.signal));
  }
};

/** GETs JSON, validates it with Zod, and retries network/timeout/5xx errors with backoff. */
export const fetchJson = async <T>(options: FetchJsonOptions<T>): Promise<Result<T, HttpError>> => {
  const retries = options.retries ?? DEFAULT_RETRIES;
  let result = await attempt(options);
  for (let i = 0; i < retries && !result.ok && isRetryable(result.error); i += 1) {
    await wait(BACKOFF_MS * 2 ** i);
    result = await attempt(options);
  }
  return result;
};
