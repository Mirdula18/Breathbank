const W = 240;
const H = 100;
const PAD = 4;

/** Chart drawing area in SVG units. */
export const CHART = { W, H, PAD } as const;

const pointFor = (index: number, value: number, scale: { count: number; max: number }): string => {
  const x = PAD + (index * (W - 2 * PAD)) / Math.max(1, scale.count - 1);
  const y = H - PAD - (value / scale.max) * (H - 2 * PAD);
  return `${x.toFixed(2)},${y.toFixed(2)}`;
};

/** SVG path for a series; gaps (null) start a new sub-path. */
export const pathFor = (values: readonly (number | null)[], max: number): string => {
  const parts: string[] = [];
  let penDown = false;
  values.forEach((value, index) => {
    if (value === null) {
      penDown = false;
      return;
    }
    parts.push(`${penDown ? 'L' : 'M'}${pointFor(index, value, { count: values.length, max })}`);
    penDown = true;
  });
  return parts.join(' ');
};
