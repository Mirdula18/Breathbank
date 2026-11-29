import { useState } from 'react';
import type { Member } from '@/domain/household/types';
import { validateBlocks } from '@/domain/routine/validate';
import { en } from '@/i18n/en';
import { useHouseholdStore } from '@/stores/household';
import { useSwapStore } from '@/stores/swaps';
import { newId } from './options';

const MAX_MEMBERS = 6;

const blankMember = (index: number): Member => ({
  id: newId('member'),
  nickname: `Person ${String(index + 1)}`,
  ageBand: 'adult_21_40',
  sensitivities: [],
  blocks: [],
  feasibleModes: ['metro', 'bus'],
  buildingFiltered: false,
});

const errorFor = (member: Member): string | null => {
  const result = validateBlocks(member.blocks);
  if (result.ok) return null;
  return result.error === 'overlap' ? en.household.overlap : en.household.badTime;
};

export interface HouseholdDraft {
  readonly members: readonly Member[];
  readonly errors: ReadonlyMap<string, string>;
  readonly canAdd: boolean;
  readonly update: (member: Member) => void;
  readonly add: () => void;
  readonly remove: (id: string) => void;
  /** Validates and saves; returns true on success. */
  readonly save: () => boolean;
}

/** Local editing copy of the household, validated before it replaces the stored one. */
export function useHouseholdDraft(): HouseholdDraft {
  const stored = useHouseholdStore((s) => s.members);
  const setMembers = useHouseholdStore((s) => s.setMembers);
  const clearSwaps = useSwapStore((s) => s.clear);
  const [members, setDraft] = useState<readonly Member[]>(() =>
    stored.length > 0 ? stored : [blankMember(0)],
  );
  const [errors, setErrors] = useState<ReadonlyMap<string, string>>(new Map());
  return {
    members,
    errors,
    canAdd: members.length < MAX_MEMBERS,
    update: (member) => {
      setDraft((all) => all.map((m) => (m.id === member.id ? member : m)));
    },
    add: () => {
      setDraft((all) => [...all, blankMember(all.length)]);
    },
    remove: (id) => {
      setDraft((all) => all.filter((m) => m.id !== id));
    },
    save: () => {
      const found = new Map(
        members.flatMap((m) => (errorFor(m) ? [[m.id, errorFor(m) ?? '']] : [])),
      );
      setErrors(found);
      if (found.size > 0 || members.length === 0) return false;
      setMembers(
        members.map((m) => ({ ...m, nickname: m.nickname.trim().slice(0, 24) || 'Someone' })),
      );
      clearSwaps();
      return true;
    },
  };
}
