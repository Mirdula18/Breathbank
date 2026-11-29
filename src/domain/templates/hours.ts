export interface HourRange {
  readonly start: number;
  readonly end: number;
}

/** Collapses sorted hours into contiguous ranges: [17,18,21] → [17–19), [21–22). */
export const hourRanges = (hours: readonly number[]): HourRange[] => {
  const sorted = [...hours].sort((a, b) => a - b);
  const ranges: HourRange[] = [];
  for (const hour of sorted) {
    const last = ranges.at(-1);
    if (last?.end === hour) ranges[ranges.length - 1] = { start: last.start, end: hour + 1 };
    else ranges.push({ start: hour, end: hour + 1 });
  }
  return ranges;
};
