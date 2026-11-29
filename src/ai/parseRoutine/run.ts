import type { Result } from '@/domain/shared/result';
import type { ModelId } from '@/services/gemini/models';
import { LruCache } from '../shared/cache';
import { createRateLimiter } from '../shared/rateLimit';
import { runTask, type TaskError } from '../shared/runTask';
import { sanitize, stripTags } from '../shared/sanitize';
import { guardRoutine, type RoutineDraft } from './guard';
import { DESCRIPTION_MAX } from './limits';
import { PROMPT_VERSION, ROUTINE_SYSTEM, routineUserMessage } from './prompt';
import { ROUTINE_JSON_SCHEMA } from './schema';

const MIN_INTERVAL_MS = 5_000;

const cache = new LruCache<RoutineDraft>(10);
const limiter = createRateLimiter(MIN_INTERVAL_MS);

/** Turns a plain-language day into a draft routine. The draft is never applied without user confirmation. */
export const runParseRoutine = (input: {
  readonly apiKey: string;
  readonly model: ModelId;
  readonly description: string;
  readonly signal?: AbortSignal;
}): Promise<Result<RoutineDraft, TaskError>> => {
  const description = stripTags(sanitize(input.description, DESCRIPTION_MAX));
  return runTask({
    apiKey: input.apiKey,
    model: input.model,
    system: ROUTINE_SYSTEM,
    user: routineUserMessage(description),
    jsonSchema: ROUTINE_JSON_SCHEMA,
    cacheKey: `${String(PROMPT_VERSION)}|${input.model}|${description}`,
    cache,
    limiter,
    guard: (raw) => guardRoutine(raw, description),
    ...(input.signal ? { signal: input.signal } : {}),
  });
};
