import type { SelectedPlace } from '@/stores/location';

// Approximate bounding box of India (DATA_SOURCES §1.3).
const INDIA = { minLat: 6, maxLat: 37.6, minLon: 68, maxLon: 97.5 };

/** True when coordinates fall inside India's bounding box. */
export const inIndia = (lat: number, lon: number): boolean =>
  lat >= INDIA.minLat && lat <= INDIA.maxLat && lon >= INDIA.minLon && lon <= INDIA.maxLon;

/** The nearest place from a list, by squared degree distance (a convenience label only). */
export const nearest = (
  lat: number,
  lon: number,
  places: readonly SelectedPlace[],
): SelectedPlace | null =>
  places.reduce<SelectedPlace | null>((best, p) => {
    const d = (p.latitude - lat) ** 2 + (p.longitude - lon) ** 2;
    const bestD = best ? (best.latitude - lat) ** 2 + (best.longitude - lon) ** 2 : Infinity;
    return d < bestD ? p : best;
  }, null);
