import { useState, type KeyboardEvent } from 'react';

const CLOSED = -2;

export interface Combobox {
  readonly active: number;
  readonly open: boolean;
  readonly reset: () => void;
  readonly close: () => void;
  readonly onKeyDown: (event: KeyboardEvent) => void;
}

/** Keyboard model for a combobox list: arrows move, Enter picks, Escape closes. */
export function useCombobox<T>(options: {
  readonly items: readonly T[];
  readonly onPick: (item: T) => void;
}): Combobox {
  const [active, setActive] = useState(-1);
  const keys: Readonly<Record<string, () => void>> = {
    ArrowDown: () => {
      setActive((a) => Math.min(options.items.length - 1, a + 1));
    },
    ArrowUp: () => {
      setActive((a) => Math.max(0, a - 1));
    },
    Enter: () => {
      const item = options.items[active];
      if (item === undefined) return;
      options.onPick(item);
      setActive(CLOSED);
    },
    Escape: () => {
      setActive(CLOSED);
    },
  };
  return {
    active,
    open: options.items.length > 0 && active !== CLOSED,
    reset: () => {
      setActive(-1);
    },
    close: () => {
      setActive(CLOSED);
    },
    onKeyDown: (event) => {
      const handler = keys[event.key];
      if (!handler) return;
      event.preventDefault();
      handler();
    },
  };
}
