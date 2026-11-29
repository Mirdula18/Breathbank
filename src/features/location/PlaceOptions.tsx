import type { JSX, KeyboardEvent } from 'react';
import type { Place } from '@/services/openMeteo/geocoding';
import { cx } from '@/ui/cx';

/** The listbox of place options; the input keeps focus (aria-activedescendant). */
export function PlaceOptions(props: {
  readonly id: string;
  readonly label: string;
  readonly open: boolean;
  readonly places: readonly Place[];
  readonly active: number;
  readonly onPick: (place: Place) => void;
  readonly onKeyDown: (event: KeyboardEvent) => void;
}): JSX.Element {
  return (
    <div
      id={props.id}
      role="listbox"
      aria-label={props.label}
      hidden={!props.open}
      className="rounded-lg border border-line bg-bg"
    >
      {props.places.map((place, i) => (
        <div
          key={place.id}
          id={`${props.id}-opt-${String(i)}`}
          role="option"
          aria-selected={i === props.active}
          tabIndex={-1}
          onClick={() => {
            props.onPick(place);
          }}
          onKeyDown={props.onKeyDown}
          className={cx('min-h-11 cursor-pointer px-3 py-2', i === props.active && 'bg-surface-2')}
        >
          {place.name}
          {place.region ? <span className="text-ink-muted">, {place.region}</span> : null}
        </div>
      ))}
    </div>
  );
}
