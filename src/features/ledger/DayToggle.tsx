import type { JSX } from 'react';
import { en } from '@/i18n/en';
import { useUiStore, type DayChoice } from '@/stores/ui';
import { cx } from '@/ui/cx';

const CHOICES: readonly DayChoice[] = ['today', 'tomorrow'];

/** Today / Tomorrow selector (radio group). */
export function DayToggle(): JSX.Element {
  const day = useUiStore((s) => s.day);
  const setDay = useUiStore((s) => s.setDay);
  return (
    <fieldset className="flex items-center gap-2">
      <legend className="sr-only">{en.day.label}</legend>
      {CHOICES.map((choice) => (
        <label
          key={choice}
          className={cx(
            'flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3',
            day === choice ? 'border-accent bg-surface-2 font-semibold' : 'border-line',
          )}
        >
          <input
            type="radio"
            name="day"
            value={choice}
            checked={day === choice}
            onChange={() => {
              setDay(choice);
            }}
          />
          {en.day[choice]}
        </label>
      ))}
    </fieldset>
  );
}
