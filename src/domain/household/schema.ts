import * as z from 'zod/mini';
import { MINUTES_PER_DAY } from '../shared/time';
import {
  ACTIVITY_KINDS,
  AGE_BANDS,
  INTENSITIES,
  MODES,
  PLACES,
  SENSITIVITIES,
  WINDOW_STATES,
} from './types';

const minute = z.int().check(z.gte(0), z.lte(MINUTES_PER_DAY));
const text = (min: number, max: number) => z.string().check(z.minLength(min), z.maxLength(max));

const BlockSchema = z
  .object({
    id: text(1, 40),
    kind: z.enum(ACTIVITY_KINDS),
    start: minute,
    end: minute,
    place: z.enum(PLACES),
    intensity: z.enum(INTENSITIES),
    mode: z.optional(z.enum(MODES)),
    distanceKm: z.optional(z.number().check(z.gte(0), z.lte(200))),
    occupants: z.optional(z.int().check(z.gte(1), z.lte(8))),
    batched: z.optional(z.boolean()),
    flex: z.optional(z.object({ earliest: minute, latest: minute })),
  })
  .check(z.refine((b) => b.end > b.start, { error: 'end must be after start' }));

export const MemberSchema = z.object({
  id: text(1, 40),
  nickname: text(1, 24),
  ageBand: z.enum(AGE_BANDS),
  sensitivities: z.array(z.enum(SENSITIVITIES)).check(z.maxLength(SENSITIVITIES.length)),
  blocks: z.array(BlockSchema).check(z.maxLength(40)),
  feasibleModes: z.array(z.enum(MODES)).check(z.maxLength(MODES.length)),
  buildingFiltered: z.boolean(),
});

export const HouseholdSchema = z.object({
  members: z.array(MemberSchema).check(z.minLength(1), z.maxLength(6)),
});

export const HomeSchema = z.object({
  areaM2: z.number().check(z.gte(4), z.lte(200)),
  ceilingM: z.number().check(z.gte(2), z.lte(6)),
  purifierCadrM3h: z.number().check(z.gte(0), z.lte(2000)),
  windows: z.array(z.enum(WINDOW_STATES)).check(z.length(24)),
  purifierOn: z.array(z.boolean()).check(z.length(24)),
});
