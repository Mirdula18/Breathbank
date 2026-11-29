import * as z from 'zod/mini';
import { toJSONSchema } from 'zod/v4/core';
import { ACTIVITY_KINDS, AGE_BANDS, MODES } from '../../domain/household/types';
import { forModel } from '../shared/modelSchema';

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
const ref = z.string().check(z.minLength(1), z.maxLength(24));
const time = z.string().check(z.regex(HHMM));

export const RoutineResponseSchema = z.object({
  members: z
    .array(z.object({ ref, ageBand: z.enum([...AGE_BANDS, 'unknown']) }))
    .check(z.maxLength(6)),
  blocks: z
    .array(
      z.object({
        memberRef: ref,
        kind: z.enum(ACTIVITY_KINDS),
        start: time,
        end: time,
        mode: z.optional(z.enum(MODES)),
        distanceKm: z.optional(z.string().check(z.maxLength(6))),
      }),
    )
    .check(z.maxLength(40)),
  unparsed: z.array(z.string().check(z.maxLength(120))).check(z.maxLength(10)),
});
export type RoutineResponse = z.infer<typeof RoutineResponseSchema>;

/** JSON Schema sent to Gemini as responseJsonSchema (limits are enforced by Zod on the answer). */
export const ROUTINE_JSON_SCHEMA = forModel(
  toJSONSchema(RoutineResponseSchema, { target: 'draft-7' }),
);
