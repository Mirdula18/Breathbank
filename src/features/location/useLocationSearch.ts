import { useEffect, useState } from 'react';
import { searchPlaces, type Place } from '@/services/openMeteo/geocoding';

export type SearchStatus = 'idle' | 'searching' | 'done' | 'error';

const DEBOUNCE_MS = 300;

/** Debounced, cancellable place search (Open-Meteo Geocoding, India only). */
export const useLocationSearch = (
  query: string,
): { results: readonly Place[]; status: SearchStatus } => {
  const [results, setResults] = useState<readonly Place[]>([]);
  const [status, setStatus] = useState<SearchStatus>('idle');

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      setStatus('idle');
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setStatus('searching');
      void searchPlaces(query, controller.signal).then((result) => {
        if (controller.signal.aborted) return;
        setResults(result.ok ? result.value : []);
        setStatus(result.ok ? 'done' : 'error');
      });
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  return { results, status };
};
