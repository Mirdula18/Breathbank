import type { Block } from '../household/types';
import { at } from '../shared/arrays';
import { MINUTES_PER_DAY } from '../shared/time';

// Source: docs/PRD.md US-2 AC2 — gaps are "home, sedentary"; 22:00–06:00 defaults to sleep.
const SLEEP_UNTIL = 6 * 60;
const SLEEP_FROM = 22 * 60;
const CUTS = [SLEEP_UNTIL, SLEEP_FROM];

const fillerBlock = (start: number, end: number): Block => {
  const asleep = start < SLEEP_UNTIL || start >= SLEEP_FROM;
  return {
    id: `gap-${String(start)}`,
    kind: asleep ? 'sleep' : 'home',
    start,
    end,
    place: 'home',
    intensity: asleep ? 'sleep' : 'sedentary',
  };
};

const fillers = (start: number, end: number): Block[] => {
  const edges = [start, ...CUTS.filter((cut) => cut > start && cut < end), end];
  return edges.slice(1).map((edge, i) => fillerBlock(at(edges, i), edge));
};

/** Explicit blocks sorted by start, plus filler blocks covering every gap in the day. */
export const fillGaps = (blocks: readonly Block[]): Block[] => {
  const sorted = [...blocks].sort((a, b) => a.start - b.start);
  const result: Block[] = [];
  let cursor = 0;
  for (const block of sorted) {
    if (block.start > cursor) result.push(...fillers(cursor, block.start));
    result.push(block);
    cursor = Math.max(cursor, block.end);
  }
  if (cursor < MINUTES_PER_DAY) result.push(...fillers(cursor, MINUTES_PER_DAY));
  return result;
};
