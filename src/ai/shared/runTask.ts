import { err, type Result } from '@/domain/shared/result';
import type { GeminiError } from '@/services/gemini/client';
import type { LruCache } from './cache';
import type { RateLimiter } from './rateLimit';
import type { ModelCall } from './transport';

export type TaskError = GeminiError | { readonly kind: 'cooldown'; readonly waitMs: number };

export interface TaskRun<T> {
  readonly call: ModelCall;
  readonly cacheKey: string;
  readonly cache: LruCache<T>;
  readonly limiter: RateLimiter;
  readonly guard: (raw: unknown) => Result<T, GeminiError>;
  readonly signal?: AbortSignal;
}

/** Shared AI pipeline: cache → rate limit → model call (key or server) → guard → cache. */
export const runTask = async <T>(run: TaskRun<T>): Promise<Result<T, TaskError>> => {
  const cached = run.cache.get(run.cacheKey);
  if (cached !== undefined) return { ok: true, value: cached };
  const waitMs = run.limiter.tryAcquire();
  if (waitMs > 0) return err({ kind: 'cooldown', waitMs });
  const raw = await run.call(run.signal);
  if (!raw.ok) return raw;
  const guarded = run.guard(raw.value);
  if (guarded.ok) run.cache.set(run.cacheKey, guarded.value);
  return guarded;
};
