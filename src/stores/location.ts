import * as z from 'zod/mini';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { validatedPersist } from './persist';

const PlaceSchema = z.object({
  name: z.string().check(z.maxLength(80)),
  region: z.string().check(z.maxLength(80)),
  latitude: z.number().check(z.gte(-90), z.lte(90)),
  longitude: z.number().check(z.gte(-180), z.lte(180)),
});
export type SelectedPlace = z.infer<typeof PlaceSchema>;

interface LocationState {
  readonly place: SelectedPlace | null;
  setPlace: (place: SelectedPlace) => void;
  clear: () => void;
}

/** Rounds coordinates to 2 decimals (~1 km) for privacy. */
const rounded = (place: SelectedPlace): SelectedPlace => ({
  ...place,
  latitude: Math.round(place.latitude * 100) / 100,
  longitude: Math.round(place.longitude * 100) / 100,
});

export const useLocationStore = create<LocationState>()(
  persist(
    (set) => ({
      place: null,
      setPlace: (place) => {
        set({ place: rounded(place) });
      },
      clear: () => {
        set({ place: null });
      },
    }),
    validatedPersist({
      name: 'location',
      version: 1,
      schema: z.object({ place: z.nullable(PlaceSchema) }),
      pick: (s: LocationState) => ({ place: s.place }),
    }),
  ),
);
