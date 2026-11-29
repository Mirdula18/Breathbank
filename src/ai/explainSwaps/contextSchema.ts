import * as z from 'zod/mini';
import type { ExplainContext } from './prompt';

// Bounds mirror the client limits: 6 members (household schema), 12 swaps (MAX_SWAPS),
// ids ≤ 40 (household schema) and swap ids built from two of them.
const MAX_MEMBERS = 6;
const MAX_SWAPS = 12;
const NUMBER_LIMIT = 1_000_000;

const text = (max: number) => z.string().check(z.maxLength(max));
const amount = z.number().check(z.gte(-NUMBER_LIMIT), z.lte(NUMBER_LIMIT));
const hourLabel = text(5);

// Validates an ExplainContext sent by the browser to the server-side proxy (AI_DESIGN §4.2).
const ExplainContextSchema = z.object({
  language: z.enum(['en', 'hi']),
  place: text(120),
  air: z.object({
    aqi: z.nullable(amount),
    band: text(40),
    dominant: text(40),
    pm25Now: z.nullable(amount),
    cleanestHours: z.array(hourLabel).check(z.maxLength(24)),
    stillAirUntil: z.nullable(hourLabel),
  }),
  members: z
    .array(
      z.object({
        id: text(40),
        nickname: text(48),
        ageBand: text(24),
        sensitive: z.boolean(),
        doseUg: amount,
        whoDayMultiple: amount,
        biggestActivity: text(40),
      }),
    )
    .check(z.maxLength(MAX_MEMBERS)),
  swaps: z
    .array(
      z.object({
        id: text(120),
        kind: text(40),
        memberIds: z.array(text(40)).check(z.maxLength(MAX_MEMBERS)),
        title: text(160),
        doseSavedUg: amount,
        doseSavedPct: amount,
        co2SavedKg: amount,
      }),
    )
    .check(z.maxLength(MAX_SWAPS)),
});

/** Parses untrusted input into an ExplainContext, or null when it does not match. */
export const parseExplainContext = (raw: unknown): ExplainContext | null => {
  const parsed = ExplainContextSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
};
