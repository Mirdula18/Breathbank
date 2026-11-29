import { useId, type JSX } from 'react';
import { en } from '@/i18n/en';
import { useLocationStore, type SelectedPlace } from '@/stores/location';
import { useSwapStore } from '@/stores/swaps';
import { useUiStore } from '@/stores/ui';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { QUICK_PICKS } from '../household/samples';
import { PlaceCombobox } from './PlaceCombobox';
import { useGeolocation } from './useGeolocation';

/** Pan-India location: search, device location (on request) and regional quick picks. */
export function LocationPicker(): JSX.Element {
  const titleId = useId();
  const place = useLocationStore((s) => s.place);
  const setPlace = useLocationStore((s) => s.setPlace);
  const clearSwaps = useSwapStore((s) => s.clear);
  const announce = useUiStore((s) => s.announce);
  const pick = (next: SelectedPlace): void => {
    setPlace(next);
    clearSwaps();
    announce(`${en.location.selected}: ${next.name}`);
  };
  const geo = useGeolocation(pick);
  return (
    <Card title={en.location.title} titleId={titleId}>
      <PlaceCombobox onSelect={pick} />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button onClick={geo.locate} disabled={geo.status === 'locating'}>
          {geo.status === 'locating' ? en.location.locating : en.location.useMine}
        </Button>
        {geo.message ? (
          <p role="alert" className="text-sm font-medium text-danger">
            {geo.message}
          </p>
        ) : null}
      </div>
      <h3 className="mt-4 mb-2 text-sm font-semibold">{en.location.quickPicks}</h3>
      <ul className="flex flex-wrap gap-2">
        {QUICK_PICKS.map((p) => (
          <li key={p.name}>
            <Button
              aria-pressed={place?.name === p.name}
              onClick={() => {
                pick(p);
              }}
            >
              {p.name}
            </Button>
          </li>
        ))}
      </ul>
      {place ? (
        <p className="mt-3 text-sm">
          {en.location.selected}: <strong>{place.name}</strong>
          {place.region ? `, ${place.region}` : ''}
        </p>
      ) : null}
    </Card>
  );
}
