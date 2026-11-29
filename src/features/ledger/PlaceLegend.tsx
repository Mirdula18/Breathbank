import type { JSX } from 'react';
import { PLACES } from '@/domain/household/types';
import { en } from '@/i18n/en';
import { PLACE_SWATCH } from '@/ui/placeStyles';

/** Legend for the dose bars: colour swatch plus text for each place. */
export function PlaceLegend(): JSX.Element {
  return (
    <div className="flex flex-col gap-1">
      <p className="text-sm font-medium">{en.ledger.legend}</p>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {PLACES.map((p) => (
          <li key={p} className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className={`inline-block h-3 w-5 rounded-sm ${PLACE_SWATCH[p]}`}
            />
            {en.places[p]}
          </li>
        ))}
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="inline-block h-4 w-0.5 bg-ink" />
          WHO-day
        </li>
      </ul>
    </div>
  );
}
