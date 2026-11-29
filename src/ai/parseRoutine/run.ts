import type { Result } from '@/domain/shared/result';
import type { ModelId } from '@/services/gemini/models';
import { LruCache } from '../shared/cache';
import { createRateLimiter } from '../shared/rateLimit';
import { runTask, type TaskError } from '../shared/runTask';
import { sanitize, stripTags } from '../shared/sanitize';
import { makeCall, type AiAuth } from '../shared/transport';
import { guardRoutine, type RoutineDraft } from './guard';
import { DESCRIPTION_MAX } from './limits';
import { PROMPT_VERSION, ROUTINE_SYSTEM, routineUserMessage } from './prompt';
import { ROUTINE_JSON_SCHEMA } from './schema';

const MIN_INTERVAL_MS = 5_000;

const cache = new LruCache<RoutineDraft>(10);
const limiter = createRateLimiter(MIN_INTERVAL_MS);

/** Turns a plain-language day into a draft routine. The draft is never applied without user confirmation. */
export const runParseRoutine = (input: {
  readonly auth: AiAuth;
  readonly model: ModelId;
  readonly description: string;
  readonly signal?: AbortSignal;
}): Promise<Result<RoutineDraft, TaskError>> => {
  const description = stripTags(sanitize(input.description, DESCRIPTION_MAX));
  return runTask({
    call: makeCall({
      auth: input.auth,
      model: input.model,
      prompt: {
        system: ROUTINE_SYSTEM,
        user: routineUserMessage(description),
        jsonSchema: ROUTINE_JSON_SCHEMA,
      },
      proxy: { task: 'routine', body: { description } },
    }),
    cacheKey: `${String(PROMPT_VERSION)}|${input.auth.mode}|${input.model}|${description}`,
    cache,
    limiter,
    guard: (raw) => guardRoutine(raw, description),
    ...(input.signal ? { signal: input.signal } : {}),
  });
};
