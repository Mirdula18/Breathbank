import type { AgeBand, Member } from '@/domain/household/types';
import { makeBlock } from '@/domain/routine/makeBlock';
import { hasOverlap } from '@/domain/routine/validate';
import type { DraftBlock, RoutineDraft } from './guard';

const DEFAULT_AGE: AgeBand = 'adult_21_40';
const FLEX_HOURS = 3;

const flexFor = (block: DraftBlock) =>
  makeBlock({ id: 'x', kind: block.kind, start: 0, end: 1 }).place === 'outdoor'
    ? {
        flex: {
          earliest: Math.max(0, block.start - FLEX_HOURS * 60),
          latest: Math.min(1440, block.end + FLEX_HOURS * 60),
        },
      }
    : {};

const toMember = (
  draftMember: RoutineDraft['members'][number],
  blocks: readonly DraftBlock[],
  index: number,
): Member => {
  const { ref, ageBand } = draftMember;
  const own = blocks
    .filter((b) => b.memberRef === ref)
    .map((b, i) =>
      makeBlock({
        id: `ai-${String(index)}-${String(i)}`,
        kind: b.kind,
        start: b.start,
        end: b.end,
        ...(b.mode ? { mode: b.mode } : {}),
        ...(b.distanceKm === undefined ? {} : { distanceKm: b.distanceKm }),
        ...flexFor(b),
      }),
    );
  return {
    id: `member-ai-${String(index)}`,
    nickname: ref.slice(0, 24),
    ageBand: ageBand === 'unknown' ? DEFAULT_AGE : ageBand,
    sensitivities: [],
    blocks: hasOverlap(own) ? [] : own,
    feasibleModes: ['metro', 'bus'],
    buildingFiltered: false,
  };
};

/** Converts a confirmed draft into household members (overlapping days are left empty for editing). */
export const draftToMembers = (draft: RoutineDraft): Member[] =>
  draft.members.slice(0, 6).map((m, i) => toMember(m, draft.blocks, i));
