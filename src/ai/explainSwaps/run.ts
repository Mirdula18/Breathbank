import type { Result } from '@/domain/shared/result';
import type { ModelId } from '@/services/gemini/models';
import { LruCache } from '../shared/cache';
import { createRateLimiter } from '../shared/rateLimit';
import { runTask, type TaskError } from '../shared/runTask';
import { makeCall, type AiAuth } from '../shared/transport';
import { guardExplain, type ExplainText } from './guard';
import {
  cleanContext,
  EXPLAIN_SYSTEM,
  explainUserMessage,
  PROMPT_VERSION,
  type ExplainContext,
} from './prompt';
import { EXPLAIN_JSON_SCHEMA } from './schema';

const CACHE_SIZE = 20;
const MIN_INTERVAL_MS = 20_000;

const cache = new LruCache<ExplainText>(CACHE_SIZE);
const limiter = createRateLimiter(MIN_INTERVAL_MS);

/** Asks Gemini (own key or server key) to explain the computed swaps; every field is validated here. */
export const runExplainSwaps = (input: {
  readonly auth: AiAuth;
  readonly model: ModelId;
  readonly context: ExplainContext;
  readonly signal?: AbortSignal;
}): Promise<Result<ExplainText, TaskError>> => {
  const context = cleanContext(input.context);
  const user = explainUserMessage(context);
  return runTask({
    call: makeCall({
      auth: input.auth,
      model: input.model,
      prompt: { system: EXPLAIN_SYSTEM, user, jsonSchema: EXPLAIN_JSON_SCHEMA },
      proxy: { task: 'explain', body: { context } },
    }),
    cacheKey: `${String(PROMPT_VERSION)}|${input.auth.mode}|${input.model}|${user}`,
    cache,
    limiter,
    guard: (raw) => guardExplain(raw, context),
    ...(input.signal ? { signal: input.signal } : {}),
  });
};

/** Clears cached explanations and the cooldown (used when the key changes). */
export const resetExplainState = (): void => {
  cache.clear();
  limiter.reset();
};
