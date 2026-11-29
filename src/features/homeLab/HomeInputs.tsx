import { useState, type JSX } from 'react';
import type { Home } from '@/domain/household/types';
import { cfmToM3h, clamp, m3hToCfm, round } from '@/domain/shared/units';
import { en } from '@/i18n/en';
import { Field, INPUT_CLASS, type FieldControlProps } from '@/ui/Field';

type Unit = 'm3h' | 'cfm';

interface Limits {
  readonly min: number;
  readonly max: number;
  readonly step: number;
}

function NumberInput(props: {
  readonly control: FieldControlProps;
  readonly value: number;
  readonly limits: Limits;
  readonly onChange: (v: number) => void;
}): JSX.Element {
  return (
    <input
      {...props.control}
      type="number"
      inputMode="decimal"
      min={props.limits.min}
      max={props.limits.max}
      step={props.limits.step}
      value={props.value}
      onChange={(e) => {
        props.onChange(clamp(Number(e.target.value) || 0, props.limits.min, props.limits.max));
      }}
      className={INPUT_CLASS}
    />
  );
}

function UnitPicker(props: {
  readonly unit: Unit;
  readonly onChange: (u: Unit) => void;
}): JSX.Element {
  return (
    <fieldset className="flex items-center gap-3 text-sm sm:col-span-3">
      <legend className="sr-only">CADR unit</legend>
      {(['m3h', 'cfm'] as const).map((u) => (
        <label key={u} className="flex min-h-11 items-center gap-2">
          <input
            type="radio"
            name="cadr-unit"
            checked={props.unit === u}
            onChange={() => {
              props.onChange(u);
            }}
          />
          {u === 'm3h' ? en.home.unitM3h : en.home.unitCfm}
        </label>
      ))}
    </fieldset>
  );
}

function CadrField(props: {
  readonly home: Home;
  readonly unit: Unit;
  readonly onChange: (home: Home) => void;
}): JSX.Element {
  const { home, unit } = props;
  const shown = unit === 'm3h' ? home.purifierCadrM3h : round(m3hToCfm(home.purifierCadrM3h));
  const setCadr = (v: number): void => {
    props.onChange({ ...home, purifierCadrM3h: round(unit === 'm3h' ? v : cfmToM3h(v)) });
  };
  return (
    <Field
      label={`${en.home.cadr} (${unit === 'm3h' ? en.home.unitM3h : en.home.unitCfm})`}
      hint={en.home.cadrHint}
    >
      {(c) => (
        <NumberInput
          control={c}
          value={shown}
          limits={{ min: 0, max: unit === 'm3h' ? 2000 : 1200, step: 10 }}
          onChange={setCadr}
        />
      )}
    </Field>
  );
}

/** Room size and purifier rating (CADR in m³/h or CFM). */
export function HomeInputs(props: {
  readonly home: Home;
  readonly onChange: (home: Home) => void;
}): JSX.Element {
  const { home } = props;
  const [unit, setUnit] = useState<Unit>('m3h');
  const setArea = (areaM2: number): void => {
    props.onChange({ ...home, areaM2 });
  };
  const setCeiling = (ceilingM: number): void => {
    props.onChange({ ...home, ceilingM });
  };
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <Field label={en.home.area}>
        {(c) => (
          <NumberInput
            control={c}
            value={home.areaM2}
            limits={{ min: 4, max: 200, step: 1 }}
            onChange={setArea}
          />
        )}
      </Field>
      <Field label={en.home.ceiling}>
        {(c) => (
          <NumberInput
            control={c}
            value={home.ceilingM}
            limits={{ min: 2, max: 6, step: 0.1 }}
            onChange={setCeiling}
          />
        )}
      </Field>
      <CadrField home={home} unit={unit} onChange={props.onChange} />
      <UnitPicker unit={unit} onChange={setUnit} />
    </div>
  );
}
