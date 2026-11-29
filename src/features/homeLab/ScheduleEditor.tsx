import type { JSX } from 'react';
import { WINDOW_STATES, type Home, type WindowState } from '@/domain/household/types';
import { toHhmm } from '@/domain/shared/time';
import { en } from '@/i18n/en';
import { Button } from '@/ui/Button';
import { INPUT_CLASS } from '@/ui/Field';

const replaceAt = <T,>(values: readonly T[], index: number, value: T): T[] =>
  values.map((v, i) => (i === index ? value : v));

interface EditorProps {
  readonly home: Home;
  readonly onChange: (home: Home) => void;
}

function Shortcuts({ home, onChange }: EditorProps): JSX.Element {
  return (
    <div className="mb-3 flex flex-wrap gap-2">
      {WINDOW_STATES.map((w) => (
        <Button
          key={w}
          onClick={() => {
            onChange({ ...home, windows: home.windows.map(() => w) });
          }}
        >
          {en.home.allDay}: {en.home.windowStates[w]}
        </Button>
      ))}
      {home.purifierCadrM3h > 0 ? (
        <Button
          onClick={() => {
            onChange({ ...home, purifierOn: home.purifierOn.map(() => true) });
          }}
        >
          {en.home.allDay}: {en.home.purifier}
        </Button>
      ) : null}
    </div>
  );
}

function HourRow({ home, onChange, hour }: EditorProps & { readonly hour: number }): JSX.Element {
  const label = toHhmm(hour * 60);
  return (
    <tr>
      <th scope="row" className="pr-2 text-left font-normal">
        {label}
      </th>
      <td className="py-1 pr-2">
        <select
          aria-label={`${en.home.windows} ${label}`}
          className={INPUT_CLASS}
          value={home.windows[hour]}
          onChange={(e) => {
            onChange({
              ...home,
              windows: replaceAt(home.windows, hour, e.target.value as WindowState),
            });
          }}
        >
          {WINDOW_STATES.map((w) => (
            <option key={w} value={w}>
              {en.home.windowStates[w]}
            </option>
          ))}
        </select>
      </td>
      <td>
        <input
          type="checkbox"
          className="h-6 w-6"
          aria-label={`${en.home.purifier} ${label}`}
          disabled={home.purifierCadrM3h <= 0}
          checked={home.purifierOn[hour] === true}
          onChange={(e) => {
            onChange({ ...home, purifierOn: replaceAt(home.purifierOn, hour, e.target.checked) });
          }}
        />
      </td>
    </tr>
  );
}

/** Hour-by-hour window and purifier schedule, with "set all hours" shortcuts. */
export function ScheduleEditor(props: EditorProps): JSX.Element {
  return (
    <details>
      <summary className="min-h-11 cursor-pointer py-2 font-medium">{en.home.hours}</summary>
      <Shortcuts {...props} />
      <table className="w-full text-sm">
        <caption className="sr-only">{en.home.hours}</caption>
        <thead>
          <tr>
            <th scope="col" className="text-left">
              Hour
            </th>
            <th scope="col" className="text-left">
              {en.home.windows}
            </th>
            <th scope="col" className="text-left">
              {en.home.purifier}
            </th>
          </tr>
        </thead>
        <tbody>
          {props.home.windows.map((_, h) => (
            <HourRow key={h} hour={h} {...props} />
          ))}
        </tbody>
      </table>
    </details>
  );
}
