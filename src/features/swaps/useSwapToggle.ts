import { conflictsWith } from '@/domain/swaps/generateSwaps';
import type { Swap } from '@/domain/swaps/types';
import { useSwapStore } from '@/stores/swaps';
import { useUiStore } from '@/stores/ui';

export interface SwapToggle {
  readonly isOn: (swap: Swap) => boolean;
  readonly isBlocked: (swap: Swap) => boolean;
  readonly toggle: (swap: Swap, title: string) => (on: boolean) => void;
}

/** Switching swaps on and off, respecting exclusivity groups, with an announcement. */
export function useSwapToggle(accepted: readonly Swap[]): SwapToggle {
  const ids = useSwapStore((s) => s.accepted);
  const setOn = useSwapStore((s) => s.toggle);
  const announce = useUiStore((s) => s.announce);
  return {
    isOn: (swap) => ids.includes(swap.id),
    isBlocked: (swap) => !ids.includes(swap.id) && conflictsWith(swap, accepted).length > 0,
    toggle: (swap, title) => (on) => {
      setOn(swap.id, on);
      const saved = Math.round(swap.impact.doseSavedUg);
      announce(
        on ? `${title} — switched on. Saves ${String(saved)} µg.` : `${title} — switched off.`,
      );
    },
  };
}
