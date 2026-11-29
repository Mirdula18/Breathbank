import type { Block, Home, Member, Scenario } from '../household/types';
import { travelMinutes } from '../impact/speeds';
import { withMode } from '../routine/makeBlock';
import type { Change } from './types';

type ChangeOf<T extends Change['type']> = Extract<Change, { type: T }>;

const mapMember = (
  scenario: Scenario,
  memberId: string,
  update: (m: Member) => Member,
): Scenario => ({
  ...scenario,
  household: {
    members: scenario.household.members.map((m) => (m.id === memberId ? update(m) : m)),
  },
});

const mapBlock = (
  scenario: Scenario,
  target: { memberId: string; blockId: string },
  update: (b: Block) => Block,
): Scenario =>
  mapMember(scenario, target.memberId, (m) => ({
    ...m,
    blocks: m.blocks.map((b) => (b.id === target.blockId ? update(b) : b)),
  }));

const setHours = <T>(values: readonly T[], hours: readonly number[], value: T): T[] =>
  values.map((v, h) => (hours.includes(h) ? value : v));

const mapHome = (scenario: Scenario, update: (h: Home) => Home): Scenario => ({
  ...scenario,
  home: update(scenario.home),
});

const longestId = (blocks: readonly Block[]): string | null =>
  blocks.reduce<Block | null>((a, b) => ((b.distanceKm ?? 0) > (a?.distanceKm ?? -1) ? b : a), null)
    ?.id ?? null;

const batchBlocks = (blocks: readonly Block[], change: ChangeOf<'batch'>): Block[] => {
  const chosen = blocks.filter((b) => change.blockIds.includes(b.id));
  const longest = longestId(chosen);
  let cursor = change.start;
  const moved = new Map<string, Block>();
  for (const b of chosen) {
    const duration = b.end - b.start;
    moved.set(b.id, { ...b, start: cursor, end: cursor + duration, batched: b.id !== longest });
    cursor += duration;
  }
  return blocks.map((b) => moved.get(b.id) ?? b);
};

const HANDLERS: { readonly [K in Change['type']]: (s: Scenario, c: ChangeOf<K>) => Scenario } = {
  move: (s, c) =>
    mapBlock(s, c, (b) => ({ ...b, start: c.start, end: c.start + (b.end - b.start) })),
  mode: (s, c) =>
    mapBlock(s, c, (b) => ({
      ...withMode(b, c.mode),
      end: b.start + travelMinutes(b.distanceKm ?? 0, c.mode),
    })),
  occupants: (s, c) => mapBlock(s, c, (b) => ({ ...b, occupants: c.occupants })),
  indoors: (s, c) => mapBlock(s, c, (b) => ({ ...b, place: 'indoor_other' })),
  batch: (s, c) => mapMember(s, c.memberId, (m) => ({ ...m, blocks: batchBlocks(m.blocks, c) })),
  windows: (s, c) => mapHome(s, (h) => ({ ...h, windows: setHours(h.windows, c.hours, c.state) })),
  purifier: (s, c) =>
    mapHome(s, (h) => ({ ...h, purifierOn: setHours(h.purifierOn, c.hours, true) })),
};

/** Returns a new scenario with the change applied. */
export const applyChange = (scenario: Scenario, change: Change): Scenario =>
  (HANDLERS[change.type] as (s: Scenario, c: Change) => Scenario)(scenario, change);

/** Applies changes in order. */
export const applyChanges = (scenario: Scenario, changes: readonly Change[]): Scenario =>
  changes.reduce(applyChange, scenario);
