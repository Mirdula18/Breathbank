import { err, type Result } from '@/domain/shared/result';
import { generateJson, type GeminiError } from '@/services/gemini/client';
import type { ModelId } from '@/services/gemini/models';
import type { LruCache } from './cache';
import type { RateLimiter } from './rateLimit';

export type TaskError = GeminiError | { readonly kind: 'cooldown'; readonly waitMs: number };

export interface TaskRun<T> {
  readonly apiKey: string;
  readonly model: ModelId;
  readonly system: string;
  readonly user: string;
  readonly jsonSchema: unknown;
  readonly cacheKey: string;
  readonly cache: LruCache<T>;
  readonly limiter: RateLimiter;
  readonly guard: (raw: unknown) => Result<T, GeminiError>;
  readonly signal?: AbortSignal;
}

/** Shared AI pipeline: cache → rate limit → model call → guard → cache. */
export const runTask = async <T>(run: TaskRun<T>): Promise<Result<T, TaskError>> => {
  const cached = run.cache.get(run.cacheKey);
  if (cached !== undefined) return { ok: true, value: cached };
  const waitMs = run.limiter.tryAcquire();
  if (waitMs > 0) return err({ kind: 'cooldown', waitMs });
  const raw = await generateJson({
    apiKey: run.apiKey,
    model: run.model,
    system: run.system,
    user: run.user,
    jsonSchema: run.jsonSchema,
    ...(run.signal ? { signal: run.signal } : {}),
  });
  if (!raw.ok) return raw;
  const guarded = run.guard(raw.value);
  if (guarded.ok) run.cache.set(run.cacheKey, guarded.value);
  return guarded;
};
