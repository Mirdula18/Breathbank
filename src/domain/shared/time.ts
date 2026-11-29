/** Minutes in a day. */
export const MINUTES_PER_DAY = 1440;

/** Hours in a day. */
export const HOURS_PER_DAY = 24;

const HHMM = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** Parses "HH:MM" into minutes after midnight, or null when malformed. */
export const parseHhmm = (text: string): number | null => {
  const match = HHMM.exec(text.trim());
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
};

/** Formats minutes after midnight as "HH:MM" (1440 → "24:00"). */
export const toHhmm = (minutes: number): string => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

/** Formats an hour 0–24 as "5 am", "12 pm" or "midnight". */
export const formatHour = (hour: number): string => {
  const h = ((hour % 24) + 24) % 24;
  if (h === 0) return 'midnight';
  if (h === 12) return '12 pm';
  return h < 12 ? `${String(h)} am` : `${String(h - 12)} pm`;
};

/** Formats minutes after midnight as a short 12-hour clock time, e.g. "5:30 pm". */
export const formatClock = (minutes: number): string => {
  const hour = Math.floor(minutes / 60);
  const min = minutes % 60;
  if (min === 0) return formatHour(hour);
  const [h, suffix] = hour % 24 < 12 ? [hour % 12 || 12, 'am'] : [hour % 12 || 12, 'pm'];
  return `${String(h)}:${String(min).padStart(2, '0')} ${suffix}`;
};

/** Minutes after midnight for a local wall-clock Date. */
export const minutesOfDay = (date: Date): number => date.getHours() * 60 + date.getMinutes();
