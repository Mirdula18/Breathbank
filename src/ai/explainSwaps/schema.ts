import * as z from 'zod/mini';
import { toJSONSchema } from 'zod/v4/core';
import { forModel } from '../shared/modelSchema';

const text = (max: number) => z.string().check(z.maxLength(max));

export const ExplainResponseSchema = z.object({
  headline: text(160),
  members: z.array(z.object({ id: text(40), summary: text(220) })).check(z.maxLength(6)),
  swaps: z
    .array(z.object({ id: text(120), why: text(280), caveat: z.optional(text(160)) }))
    .check(z.maxLength(12)),
});

/** JSON Schema sent to Gemini as responseJsonSchema (limits are enforced by Zod on the answer). */
export const EXPLAIN_JSON_SCHEMA = forModel(
  toJSONSchema(ExplainResponseSchema, { target: 'draft-7' }),
);
