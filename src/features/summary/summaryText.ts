import type { Ledger } from '@/domain/ledger/buildLedger';
import { kg, ug } from '../ledger/format';

/** Plain-text summary for copying or sharing. */
export const summaryText = (input: {
  readonly place: string;
  readonly date: string;
  readonly before: Ledger;
  readonly after: Ledger;
  readonly titles: readonly string[];
}): string =>
  [
    `Breathbank — ${input.place}, ${input.date}`,
    `Household PM2.5 dose: ${ug(input.before.totals.doseUg)} → ${ug(input.after.totals.doseUg)}`,
    `Travel CO₂: ${kg(input.before.totals.co2Kg)} → ${kg(input.after.totals.co2Kg)}`,
    ...input.titles.map((t) => `• ${t}`),
    'Data: CAMS forecast via Open-Meteo (model estimate).',
  ].join('\n');
