import { parseExplainContext } from '../../../src/ai/explainSwaps/contextSchema';
import {
  cleanContext,
  EXPLAIN_SYSTEM,
  explainUserMessage,
} from '../../../src/ai/explainSwaps/prompt';
import { EXPLAIN_JSON_SCHEMA } from '../../../src/ai/explainSwaps/schema';
import type { FunctionContext } from '../../../server/env';
import { handleTask, type TaskPrompt } from '../../../server/handleTask';

/** Validates the computed context and builds the prompt here, so the proxy is not an open relay. */
const buildPrompt = (body: Readonly<Record<string, unknown>>): TaskPrompt | null => {
  const parsed = parseExplainContext(body.context);
  if (parsed === null) return null;
  return {
    system: EXPLAIN_SYSTEM,
    user: explainUserMessage(cleanContext(parsed)),
    jsonSchema: EXPLAIN_JSON_SCHEMA,
  };
};

/** POST /api/gemini/explain { context, model? } → { result } (AI_DESIGN §4.2). */
export const onRequest = (context: FunctionContext): Promise<Response> =>
  handleTask(context, { build: buildPrompt });
