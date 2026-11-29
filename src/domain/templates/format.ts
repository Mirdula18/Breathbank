import { formatClock } from '../shared/time';
import { hourRanges } from './hours';
import type { Language } from './labels';

const pad = (n: number): string => String(n).padStart(2, '0');

/** Clock time in the given language: "5:30 pm" or "17:30 बजे". */
export const clock = (minutes: number | null, lang: Language): string => {
  if (minutes === null) return '';
  if (lang === 'en') return formatClock(minutes);
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)} बजे`;
};

/** Hour list as ranges: "5 pm–8 pm, 9 pm–10 pm". */
export const hoursText = (hours: readonly number[], lang: Language): string =>
  hourRanges(hours)
    .map((r) => `${clock(r.start * 60, lang)}–${clock(r.end * 60, lang)}`)
    .join(', ');

/** Integer with Indian digit grouping. */
export const num = (value: number): string => new Intl.NumberFormat('en-IN').format(value);
