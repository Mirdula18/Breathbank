import * as z from 'zod/mini';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { validatedPersist } from './persist';

interface SwapState {
  /** Accepted swap ids, in the order they were switched on. */
  readonly accepted: readonly string[];
  toggle: (id: string, on: boolean) => void;
  clear: () => void;
}

export const useSwapStore = create<SwapState>()(
  persist(
    (set) => ({
      accepted: [],
      toggle: (id, on) => {
        set((s) => ({
          accepted: on
            ? [...s.accepted.filter((x) => x !== id), id]
            : s.accepted.filter((x) => x !== id),
        }));
      },
      clear: () => {
        set({ accepted: [] });
      },
    }),
    validatedPersist({
      name: 'swaps',
      version: 1,
      schema: z.object({
        accepted: z.array(z.string().check(z.maxLength(200))).check(z.maxLength(50)),
      }),
      pick: (s: SwapState) => ({ accepted: s.accepted }),
    }),
  ),
);
