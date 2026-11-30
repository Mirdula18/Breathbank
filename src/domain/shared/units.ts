// Source: docs/MODELS.md §6 (unit conversions).

/** Cubic metres per hour in one cubic foot per minute. */
const M3H_PER_CFM = 1.699;

/** Square feet in one square metre. */
export const FT2_PER_M2 = 10.764;

/** Micrograms per milligram (CO: Open-Meteo µg/m³ → CPCB mg/m³). */
export const UG_PER_MG = 1000;

/** Converts CFM to m³/h. */
export const cfmToM3h = (cfm: number): number => cfm * M3H_PER_CFM;

/** Converts m³/h to CFM. */
export const m3hToCfm = (m3h: number): number => m3h / M3H_PER_CFM;

/** Rounds to a number of decimal places. */
export const round = (value: number, decimals = 0): number => {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
};

/** Clamps a value into [min, max]. */
export const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

/** Arithmetic mean of the non-null values, or null if there are none. */
export const meanOf = (values: readonly (number | null)[]): number | null => {
  const valid = values.filter((v): v is number => v !== null);
  return valid.length === 0 ? null : valid.reduce((sum, v) => sum + v, 0) / valid.length;
};
