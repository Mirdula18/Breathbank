import type { Block, Home, Member } from '@/domain/household/types';
import { makeBlock, type BlockInput } from '@/domain/routine/makeBlock';
import type { SelectedPlace } from '@/stores/location';

// Helpers for sample households for evaluators (docs/TEST_SCENARIOS.md S1–S7). Profiles only — never air data.
export const at = (hour: number, minute = 0): number => hour * 60 + minute;
export const b = (input: BlockInput): Block => makeBlock(input);
const day = <T>(value: T): T[] => Array.from({ length: 24 }, () => value);

export const homeOf = (
  areaM2: number,
  cadr: number,
  windows: Home['windows'][number] = 'normal',
): Home => ({
  areaM2,
  ceilingM: 3,
  purifierCadrM3h: cadr,
  windows: day(windows),
  purifierOn: day(false),
});

export const person = (
  m: Omit<Member, 'sensitivities' | 'feasibleModes' | 'buildingFiltered'> & Partial<Member>,
): Member => ({
  sensitivities: [],
  feasibleModes: [],
  buildingFiltered: false,
  ...m,
});

export interface SampleHousehold {
  readonly id: string;
  readonly title: string;
  readonly persona: string;
  readonly place: SelectedPlace;
  readonly members: readonly Member[];
  readonly home: Home;
}
