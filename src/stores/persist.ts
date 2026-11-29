import type * as z from 'zod/mini';
import { createJSONStorage, type PersistOptions } from 'zustand/middleware';

/**
 * Persist options that validate stored state with Zod on load and fall back to the
 * initial state when it is invalid (ARCHITECTURE §4).
 */
export const validatedPersist = <S, P>(options: {
  readonly name: string;
  readonly version: number;
  readonly schema: z.ZodMiniType<P>;
  readonly pick: (state: S) => P;
}): PersistOptions<S, P> => ({
  name: `breathbank.${options.name}`,
  version: options.version,
  storage: createJSONStorage(() => localStorage),
  partialize: options.pick,
  merge: (persisted, current) => {
    const parsed = options.schema.safeParse(persisted);
    return parsed.success ? { ...current, ...parsed.data } : current;
  },
});
