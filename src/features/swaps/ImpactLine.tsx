import type { JSX } from 'react';
import type { Swap } from '@/domain/swaps/types';
import { round } from '@/domain/shared/units';
import { en } from '@/i18n/en';
import { kg, ug } from '../ledger/format';

/** Dose and CO₂ deltas in words (positive = saved). */
export function ImpactLine({ swap }: { readonly swap: Swap }): JSX.Element {
  const { doseSavedUg, co2SavedKg } = swap.impact;
  const pct = round(Math.max(0, ...swap.impact.perMember.map((p) => p.dayPct)));
  return (
    <p className="flex flex-wrap gap-x-4 text-sm">
      <span>
        {doseSavedUg >= 0 ? en.swaps.saves : en.swaps.adds}:{' '}
        <strong>{ug(Math.abs(doseSavedUg))}</strong>
        {doseSavedUg > 0 && pct > 0 ? ` (up to ${String(pct)}% of one person’s day)` : ''}
      </span>
      {Math.abs(co2SavedKg) >= 0.05 ? (
        <span>
          {co2SavedKg >= 0 ? en.swaps.co2Saves : en.swaps.co2Adds}:{' '}
          <strong>{kg(Math.abs(co2SavedKg))}</strong>
        </span>
      ) : null}
    </p>
  );
}
