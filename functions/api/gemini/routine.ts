import { DESCRIPTION_MAX } from '../../../src/ai/parseRoutine/limits';
import { ROUTINE_SYSTEM, routineUserMessage } from '../../../src/ai/parseRoutine/prompt';
import { ROUTINE_JSON_SCHEMA } from '../../../src/ai/parseRoutine/schema';
import { sanitize, stripTags } from '../../../src/ai/shared/sanitize';
import type { FunctionContext } from '../../../server/env';
import { handleTask, type TaskPrompt } from '../../../server/handleTask';

/** Sanitises the description and builds the prompt here, so the proxy is not an open relay. */
const buildPrompt = (body: Readonly<Record<string, unknown>>): TaskPrompt | null => {
  const raw = body.description;
  if (typeof raw !== 'string' || raw.length > DESCRIPTION_MAX) return null;
  const description = stripTags(sanitize(raw, DESCRIPTION_MAX));
  if (description === '') return null;
  return {
    system: ROUTINE_SYSTEM,
    user: routineUserMessage(description),
    jsonSchema: ROUTINE_JSON_SCHEMA,
  };
};

/** POST /api/gemini/routine { description, model? } → { result } (AI_DESIGN §4.1). */
export const onRequest = (context: FunctionContext): Promise<Response> =>
  handleTask(context, { build: buildPrompt });
