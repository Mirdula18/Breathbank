import type { JSX } from 'react';
import { cx } from './cx';

/** An accessible on/off switch with a visible label (ARIA switch pattern). */
export function Switch(props: {
  readonly checked: boolean;
  readonly onChange: (checked: boolean) => void;
  readonly label: string;
  readonly disabled?: boolean;
  readonly describedBy?: string;
}): JSX.Element {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={props.checked}
      aria-label={props.label}
      aria-describedby={props.describedBy}
      disabled={props.disabled}
      onClick={() => {
        props.onChange(!props.checked);
      }}
      className={cx(
        'relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border-2 transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        props.checked ? 'border-accent bg-accent' : 'border-ink-muted bg-surface-2',
      )}
    >
      <span
        aria-hidden="true"
        className={cx(
          'inline-block h-6 w-6 rounded-full shadow transition-transform',
          props.checked ? 'translate-x-6 bg-accent-ink' : 'translate-x-0.5 bg-ink-muted',
        )}
      />
    </button>
  );
}
