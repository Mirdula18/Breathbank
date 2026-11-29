import type { AgeBand } from '@/domain/household/types';
import { err, ok, type Result } from '@/domain/shared/result';
import { parseHhmm } from '@/domain/shared/time';
import type { GeminiError } from '@/services/gemini/client';
import { numbersIn } from '../shared/numericGuard';
import { RoutineResponseSchema, type RoutineResponse } from './schema';

export interface DraftBlock {
  readonly memberRef: string;
  readonly kind: RoutineResponse['blocks'][number]['kind'];
  readonly start: number;
  readonly end: number;
  readonly mode?: RoutineResponse['blocks'][number]['mode'];
  readonly distanceKm?: number;
}

export interface RoutineDraft {
  readonly members: readonly { readonly ref: string; readonly ageBand: AgeBand | 'unknown' }[];
  readonly blocks: readonly DraftBlock[];
  readonly unparsed: readonly string[];
}

type RawBlock = RoutineResponse['blocks'][number];

const distanceFrom = (raw: RawBlock, inputNumbers: ReadonlySet<string>): number | undefined => {
  if (raw.distanceKm === undefined) return undefined;
  const [n] = numbersIn(raw.distanceKm);
  return n !== undefined && inputNumbers.has(n) && Number(n) > 0 ? Number(n) : undefined;
};

const toDraftBlock = (raw: RawBlock, inputNumbers: ReadonlySet<string>): DraftBlock | null => {
  const start = parseHhmm(raw.start);
  const end = parseHhmm(raw.end);
  if (start === null || end === null || end <= start) return null;
  const distanceKm = distanceFrom(raw, inputNumbers);
  return {
    memberRef: raw.memberRef,
    kind: raw.kind,
    start,
    end,
    ...(raw.mode ? { mode: raw.mode } : {}),
    ...(distanceKm === undefined ? {} : { distanceKm }),
  };
};

/** Schema check, member references, valid times, and distances copied from the user's text (AI_DESIGN §5.2). */
export const guardRoutine = (
  raw: unknown,
  description: string,
): Result<RoutineDraft, GeminiError> => {
  const parsed = RoutineResponseSchema.safeParse(raw);
  if (!parsed.success) return err({ kind: 'bad-json' });
  const refs = new Set(parsed.data.members.map((m) => m.ref));
  const inputNumbers = new Set(numbersIn(description));
  const blocks: DraftBlock[] = [];
  const unparsed = [...parsed.data.unparsed];
  for (const rawBlock of parsed.data.blocks) {
    const block = refs.has(rawBlock.memberRef) ? toDraftBlock(rawBlock, inputNumbers) : null;
    if (block) blocks.push(block);
    else unparsed.push(`${rawBlock.kind} ${rawBlock.start}–${rawBlock.end}`);
  }
  return ok({ members: parsed.data.members, blocks, unparsed });
};
