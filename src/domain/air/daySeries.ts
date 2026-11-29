import { HOURS_PER_DAY } from '../shared/time';

/** Index in an hourly ISO time array ("YYYY-MM-DDTHH:00") for a date and hour, or -1. */
export const hourIndex = (times: readonly string[], date: string, hour: number): number =>
  times.indexOf(`${date}T${String(hour).padStart(2, '0')}:00`);

/** The 24 hourly values for a calendar date (null where the series has no value). */
export const daySlice = <T>(input: {
  readonly times: readonly string[];
  readonly values: readonly (T | null)[];
  readonly date: string;
}): (T | null)[] => {
  const start = hourIndex(input.times, input.date, 0);
  return Array.from({ length: HOURS_PER_DAY }, (_, h) =>
    start === -1 ? null : (input.values[start + h] ?? null),
  );
};

/** ISO date ("YYYY-MM-DD") for a local Date, shifted by whole days. */
export const isoDate = (date: Date, addDays = 0): string => {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate() + addDays);
  return `${String(d.getFullYear())}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
