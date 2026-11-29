import { useId, useState } from 'react';
import type { Place } from '@/services/openMeteo/geocoding';
import { useCombobox, type Combobox } from './useCombobox';
import { useLocationSearch, type SearchStatus } from './useLocationSearch';

export interface PlaceComboboxModel {
  readonly id: string;
  readonly query: string;
  readonly setQuery: (query: string) => void;
  readonly results: readonly Place[];
  readonly status: SearchStatus;
  readonly box: Combobox;
  readonly pick: (place: Place) => void;
}

/** State for the place combobox: query, debounced results and keyboard model. */
export function usePlaceCombobox(onSelect: (place: Place) => void): PlaceComboboxModel {
  const id = useId();
  const [query, setQuery] = useState('');
  const { results, status } = useLocationSearch(query);
  const choose = (place: Place): void => {
    onSelect(place);
    setQuery(`${place.name}, ${place.region}`);
  };
  const box = useCombobox({ items: results, onPick: choose });
  return {
    id,
    query,
    setQuery: (next) => {
      setQuery(next);
      box.reset();
    },
    results,
    status,
    box,
    pick: (place) => {
      choose(place);
      box.close();
    },
  };
}
