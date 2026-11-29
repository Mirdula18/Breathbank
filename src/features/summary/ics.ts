import type { Scenario } from '@/domain/household/types';
import { hourRanges } from '@/domain/templates/hours';
import type { Swap } from '@/domain/swaps/types';

export interface CalendarItem {
  readonly title: string;
  readonly start: number;
  readonly end: number;
}

const blockDuration = (
  scenario: Scenario,
  change: Extract<Swap['change'], { type: 'move' }>,
): number => {
  const block = scenario.household.members
    .find((m) => m.id === change.memberId)
    ?.blocks.find((b) => b.id === change.blockId);
  return block ? block.end - block.start : 60;
};

/** Time-bound items for the calendar from accepted swaps (moves and window/purifier hours). */
export const calendarItems = (
  swaps: readonly { swap: Swap; title: string }[],
  scenario: Scenario,
): CalendarItem[] =>
  swaps.flatMap(({ swap, title }) => {
    const { change } = swap;
    if (change.type === 'move')
      return [{ title, start: change.start, end: change.start + blockDuration(scenario, change) }];
    if (change.type === 'batch') return [{ title, start: change.start, end: change.start + 60 }];
    if (change.type === 'windows' || change.type === 'purifier') {
      return hourRanges(change.hours).map((r) => ({ title, start: r.start * 60, end: r.end * 60 }));
    }
    return [];
  });

const escapeText = (text: string): string =>
  text.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');

const stamp = (date: string, minutes: number): string => {
  const h = String(Math.floor(minutes / 60)).padStart(2, '0');
  const m = String(minutes % 60).padStart(2, '0');
  return `${date.replace(/-/g, '')}T${h}${m}00`;
};

const event = (item: CalendarItem, date: string, index: number): string[] => [
  'BEGIN:VEVENT',
  `UID:breathbank-${date}-${String(index)}@breathbank.app`,
  `DTSTAMP:${stamp(date, 0)}Z`,
  `DTSTART;TZID=Asia/Kolkata:${stamp(date, item.start)}`,
  `DTEND;TZID=Asia/Kolkata:${stamp(date, Math.min(item.end, 1439))}`,
  `SUMMARY:${escapeText(item.title)}`,
  'END:VEVENT',
];

const TIMEZONE = [
  'BEGIN:VTIMEZONE',
  'TZID:Asia/Kolkata',
  'BEGIN:STANDARD',
  'DTSTART:19700101T000000',
  'TZOFFSETFROM:+0530',
  'TZOFFSETTO:+0530',
  'TZNAME:IST',
  'END:STANDARD',
  'END:VTIMEZONE',
];

/** An iCalendar file for the day's time-bound swaps. */
export const buildIcs = (items: readonly CalendarItem[], date: string): string =>
  [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Breathbank//Clean-air plan//EN',
    'CALSCALE:GREGORIAN',
    ...TIMEZONE,
    ...items.flatMap((item, i) => event(item, date, i)),
    'END:VCALENDAR',
  ].join('\r\n');
