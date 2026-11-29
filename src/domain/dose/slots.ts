import type { Block } from '../household/types';

export interface HourShare {
  readonly hour: number;
  readonly minutes: number;
}

/** Splits a block into the minutes it spends in each clock hour. */
export const hourShares = (block: Pick<Block, 'start' | 'end'>): HourShare[] => {
  const shares: HourShare[] = [];
  for (let hour = Math.floor(block.start / 60); hour * 60 < block.end; hour += 1) {
    const from = Math.max(block.start, hour * 60);
    const to = Math.min(block.end, (hour + 1) * 60);
    shares.push({ hour, minutes: to - from });
  }
  return shares;
};
