import * as z from 'zod/mini';
import { toJSONSchema } from 'zod/v4/core';

const text = (max: number) => z.string().check(z.maxLength(max));

export const ExplainResponseSchema = z.object({
  headline: text(160),
  members: z.array(z.object({ id: text(40), summary: text(220) })).check(z.maxLength(6)),
  swaps: z
    .array(z.object({ id: text(120), why: text(280), caveat: z.optional(text(160)) }))
    .check(z.maxLength(12)),
});

/** JSON Schema sent to Gemini as responseJsonSchema. */
export const EXPLAIN_JSON_SCHEMA = toJSONSchema(ExplainResponseSchema, { target: 'draft-7' });
