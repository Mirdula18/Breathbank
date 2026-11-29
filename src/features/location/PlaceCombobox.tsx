import type { JSX } from 'react';
import { en } from '@/i18n/en';
import type { Place } from '@/services/openMeteo/geocoding';
import { INPUT_CLASS } from '@/ui/Field';
import { PlaceOptions } from './PlaceOptions';
import type { SearchStatus } from './useLocationSearch';
import { usePlaceCombobox } from './usePlaceCombobox';

const STATUS_TEXT: Readonly<Record<SearchStatus, (count: number) => string>> = {
  idle: () => '',
  searching: () => en.location.searching,
  error: () => en.location.searchError,
  done: (count) => (count === 0 ? en.location.noResults : `${String(count)} places found.`),
};

/** ARIA 1.2 combobox for searching Indian places. */
export function PlaceCombobox({
  onSelect,
}: {
  readonly onSelect: (place: Place) => void;
}): JSX.Element {
  const m = usePlaceCombobox(onSelect);
  const listId = `${m.id}-list`;
  return (
    <div className="relative flex flex-col gap-1">
      <label htmlFor={`${m.id}-input`} className="text-sm font-medium">
        {en.location.search}
      </label>
      <input
        id={`${m.id}-input`}
        role="combobox"
        aria-expanded={m.box.open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={
          m.box.active >= 0 ? `${listId}-opt-${String(m.box.active)}` : undefined
        }
        autoComplete="off"
        value={m.query}
        maxLength={60}
        onChange={(e) => {
          m.setQuery(e.target.value);
        }}
        onKeyDown={m.box.onKeyDown}
        className={INPUT_CLASS}
      />
      <PlaceOptions
        id={listId}
        label={en.location.search}
        open={m.box.open}
        places={m.results}
        active={m.box.active}
        onPick={m.pick}
        onKeyDown={m.box.onKeyDown}
      />
      <p role="status" className="text-sm text-ink-muted">
        {STATUS_TEXT[m.status](m.results.length)}
      </p>
    </div>
  );
}
