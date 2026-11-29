import * as z from 'zod/mini';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { HomeSchema, MemberSchema } from '@/domain/household/schema';
import type { Home, Member } from '@/domain/household/types';
import { validatedPersist } from './persist';

const hours = <T>(value: T): T[] => Array.from({ length: 24 }, () => value);

const DEFAULT_HOME: Home = {
  areaM2: 16,
  ceilingM: 3,
  purifierCadrM3h: 0,
  windows: hours('normal' as const),
  purifierOn: hours(false),
};

interface HouseholdState {
  readonly members: readonly Member[];
  readonly home: Home;
  readonly sampleId: string | null;
  load: (input: { members: readonly Member[]; home: Home; sampleId: string | null }) => void;
  setMembers: (members: readonly Member[]) => void;
  setHome: (home: Home) => void;
  clear: () => void;
}

export const useHouseholdStore = create<HouseholdState>()(
  persist(
    (set) => ({
      members: [],
      home: DEFAULT_HOME,
      sampleId: null,
      load: ({ members, home, sampleId }) => {
        set({ members, home, sampleId });
      },
      setMembers: (members) => {
        set({ members, sampleId: null });
      },
      setHome: (home) => {
        set({ home });
      },
      clear: () => {
        set({ members: [], home: DEFAULT_HOME, sampleId: null });
      },
    }),
    validatedPersist({
      name: 'household',
      version: 1,
      schema: z.object({
        members: z.array(MemberSchema).check(z.maxLength(6)),
        home: HomeSchema,
        sampleId: z.nullable(z.string()),
      }) as unknown as z.ZodMiniType<{
        members: readonly Member[];
        home: Home;
        sampleId: string | null;
      }>,
      pick: (s: HouseholdState) => ({ members: s.members, home: s.home, sampleId: s.sampleId }),
    }),
  ),
);
