// Still-air heuristic (low boundary layer and calm wind), used only in explanatory text.
const LOW_MIXING_M = 300;
const CALM_KMH = 5;

/** True for hours with a shallow mixing layer and calm wind ("still air"). */
export const stillAirHours = (input: {
  readonly boundaryLayerM: readonly (number | null)[];
  readonly windKmh: readonly (number | null)[];
}): boolean[] =>
  input.boundaryLayerM.map((blh, h) => {
    const wind = input.windKmh[h] ?? null;
    return blh !== null && wind !== null && blh < LOW_MIXING_M && wind < CALM_KMH;
  });

/** First hour at or after `fromHour` that is not still, if still air holds at `fromHour`. */
export const stillUntil = (still: readonly boolean[], fromHour: number): number | null => {
  if (still[fromHour] !== true) return null;
  const next = still.findIndex((s, h) => h > fromHour && !s);
  return next === -1 ? null : next;
};
