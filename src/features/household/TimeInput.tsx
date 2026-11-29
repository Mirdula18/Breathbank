import type { JSX } from 'react';
import { INPUT_CLASS } from '@/ui/Field';

/** Labelled 24-hour time input. */
export function TimeInput(props: {
  readonly label: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
}): JSX.Element {
  return (
    <label className="flex flex-col text-sm">
      {props.label}
      <input
        type="time"
        step={300}
        className={INPUT_CLASS}
        value={props.value}
        onChange={(e) => {
          props.onChange(e.target.value);
        }}
      />
    </label>
  );
}
