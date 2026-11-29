import type { Block, Home, Member, Scenario } from '@/domain/household/types';
import { makeBlock, type BlockInput } from '@/domain/routine/makeBlock';

export const h = (hour: number, minute = 0): number => hour * 60 + minute;

export const flat = (value: number | null): (number | null)[] =>
  Array.from({ length: 24 }, () => value);

/** Clean afternoons, dirty mornings and evenings — a typical winter smog curve. */
export const winterDay = (): number[] => [
  180, 190, 200, 210, 220, 230, 240, 250, 230, 190, 150, 110, 80, 70, 75, 95, 130, 190, 240, 260,
  250, 230, 210, 195,
];

export const block = (
  input: Partial<BlockInput> & Pick<BlockInput, 'kind' | 'start' | 'end'>,
): Block => makeBlock({ id: input.id ?? `${input.kind}-${String(input.start)}`, ...input });

export const member = (overrides: Partial<Member> = {}): Member => ({
  id: 'm1',
  nickname: 'Priya',
  ageBand: 'adult_21_40',
  sensitivities: [],
  blocks: [],
  feasibleModes: [],
  buildingFiltered: false,
  ...overrides,
});

export const home = (overrides: Partial<Home> = {}): Home => ({
  areaM2: 18,
  ceilingM: 3,
  purifierCadrM3h: 0,
  windows: Array.from({ length: 24 }, () => 'normal' as const),
  purifierOn: Array.from({ length: 24 }, () => false),
  ...overrides,
});

export const scenario = (members: Member[], homeOverrides: Partial<Home> = {}): Scenario => ({
  household: { members },
  home: home(homeOverrides),
});
