import type { JSX } from 'react';
import type { AgeBand, Member, Mode, Sensitivity } from '@/domain/household/types';
import { en } from '@/i18n/en';
import { Field, INPUT_CLASS } from '@/ui/Field';
import { AGE_OPTIONS, MODE_OPTIONS, SENSITIVITY_OPTIONS } from './options';

const toggle = <T,>(list: readonly T[], value: T, on: boolean): T[] =>
  on ? [...list.filter((v) => v !== value), value] : list.filter((v) => v !== value);

function CheckboxGroup<T extends string>(props: {
  readonly legend: string;
  readonly options: readonly { value: T; label: string }[];
  readonly selected: readonly T[];
  readonly onChange: (next: T[]) => void;
}): JSX.Element {
  return (
    <fieldset className="flex flex-col gap-1">
      <legend className="text-sm font-medium">{props.legend}</legend>
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        {props.options.map((o) => (
          <label key={o.value} className="flex min-h-11 items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="h-5 w-5"
              checked={props.selected.includes(o.value)}
              onChange={(e) => {
                props.onChange(toggle(props.selected, o.value, e.target.checked));
              }}
            />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function BasicFields(props: {
  readonly member: Member;
  readonly set: (patch: Partial<Member>) => void;
}): JSX.Element {
  const { member, set } = props;
  return (
    <>
      <Field label={en.household.nickname} hint={en.household.nicknameHint}>
        {(control) => (
          <input
            {...control}
            className={INPUT_CLASS}
            maxLength={24}
            value={member.nickname}
            onChange={(e) => {
              set({ nickname: e.target.value });
            }}
          />
        )}
      </Field>
      <Field label={en.household.age}>
        {(control) => (
          <select
            {...control}
            className={INPUT_CLASS}
            value={member.ageBand}
            onChange={(e) => {
              set({ ageBand: e.target.value as AgeBand });
            }}
          >
            {AGE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        )}
      </Field>
    </>
  );
}

/** Nickname, age, conditions, travel options and building filtration for one member. */
export function MemberFields(props: {
  readonly member: Member;
  readonly onChange: (m: Member) => void;
}): JSX.Element {
  const { member } = props;
  const set = (patch: Partial<Member>): void => {
    props.onChange({ ...member, ...patch });
  };
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <BasicFields member={member} set={set} />
      <CheckboxGroup<Sensitivity>
        legend={en.household.sensitivities}
        options={SENSITIVITY_OPTIONS}
        selected={member.sensitivities}
        onChange={(sensitivities) => {
          set({ sensitivities });
        }}
      />
      <CheckboxGroup<Mode>
        legend={en.household.modes}
        options={MODE_OPTIONS}
        selected={member.feasibleModes}
        onChange={(feasibleModes) => {
          set({ feasibleModes });
        }}
      />
      <label className="flex min-h-11 items-center gap-2 text-sm sm:col-span-2">
        <input
          type="checkbox"
          className="h-5 w-5"
          checked={member.buildingFiltered}
          onChange={(e) => {
            set({ buildingFiltered: e.target.checked });
          }}
        />
        {en.household.filtered}
      </label>
    </div>
  );
}
