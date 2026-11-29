import type { JSX } from 'react';
import type { Block, Mode } from '@/domain/household/types';
import { isOutdoorKind } from '@/domain/routine/activityDefaults';
import { makeBlock } from '@/domain/routine/makeBlock';
import { parseHhmm, toHhmm } from '@/domain/shared/time';
import { en } from '@/i18n/en';
import { Button } from '@/ui/Button';
import { INPUT_CLASS } from '@/ui/Field';
import { KIND_OPTIONS, MODE_OPTIONS } from './options';
import { TimeInput } from './TimeInput';

const TRAVEL_KINDS = new Set(['ride', 'errand']);

/** Rebuilds a block so place and intensity stay consistent with its kind and mode. */
const rebuild = (block: Block, patch: Partial<Block>): Block => {
  const next = { ...block, ...patch };
  const travel = TRAVEL_KINDS.has(next.kind);
  return makeBlock({
    id: next.id,
    kind: next.kind,
    start: next.start,
    end: next.end,
    ...(travel && next.mode ? { mode: next.mode } : {}),
    ...(travel && next.distanceKm !== undefined ? { distanceKm: next.distanceKm } : {}),
    ...(isOutdoorKind(next.kind) && next.flex ? { flex: next.flex } : {}),
  });
};

function TravelFields(props: {
  readonly block: Block;
  readonly onChange: (b: Block) => void;
}): JSX.Element {
  const { block } = props;
  return (
    <>
      <label className="flex flex-col text-sm">
        {en.household.mode}
        <select
          className={INPUT_CLASS}
          value={block.mode ?? ''}
          onChange={(e) => {
            props.onChange(rebuild(block, { mode: e.target.value as Mode }));
          }}
        >
          <option value="">—</option>
          {MODE_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col text-sm">
        {en.household.distance}
        <input
          type="number"
          min={0}
          max={200}
          step={0.5}
          inputMode="decimal"
          className={INPUT_CLASS}
          value={block.distanceKm ?? ''}
          onChange={(e) => {
            props.onChange(
              rebuild(block, { distanceKm: Math.min(200, Math.max(0, Number(e.target.value))) }),
            );
          }}
        />
      </label>
    </>
  );
}

function FlexFields(props: {
  readonly block: Block;
  readonly onChange: (b: Block) => void;
}): JSX.Element {
  const flex = props.block.flex ?? { earliest: props.block.start, latest: props.block.end };
  const set = (key: 'earliest' | 'latest') => (value: string) => {
    const minutes = parseHhmm(value);
    if (minutes !== null)
      props.onChange(rebuild(props.block, { flex: { ...flex, [key]: minutes } }));
  };
  return (
    <>
      <TimeInput
        label={en.household.flexFrom}
        value={toHhmm(flex.earliest)}
        onChange={set('earliest')}
      />
      <TimeInput label={en.household.flexTo} value={toHhmm(flex.latest)} onChange={set('latest')} />
    </>
  );
}

function KindSelect(props: {
  readonly block: Block;
  readonly onChange: (b: Block) => void;
}): JSX.Element {
  return (
    <label className="col-span-2 flex flex-col text-sm">
      {en.household.activity}
      <select
        className={INPUT_CLASS}
        value={props.block.kind}
        onChange={(e) => {
          props.onChange(rebuild(props.block, { kind: e.target.value as Block['kind'] }));
        }}
      >
        {KIND_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Editor for one activity. */
export function BlockEditor(props: {
  readonly block: Block;
  readonly index: number;
  readonly onChange: (block: Block) => void;
  readonly onRemove: () => void;
}): JSX.Element {
  const { block } = props;
  const setTime = (key: 'start' | 'end') => (value: string) => {
    const minutes = parseHhmm(value);
    if (minutes !== null) props.onChange(rebuild(block, { [key]: minutes }));
  };
  return (
    <fieldset className="grid grid-cols-2 gap-2 rounded-lg border border-line p-3 sm:grid-cols-4">
      <legend className="px-1 text-sm font-medium">
        {en.household.activity} {props.index + 1}
      </legend>
      <KindSelect block={block} onChange={props.onChange} />
      <TimeInput
        label={en.household.from}
        value={toHhmm(block.start)}
        onChange={setTime('start')}
      />
      <TimeInput
        label={en.household.to}
        value={toHhmm(Math.min(block.end, 1439))}
        onChange={setTime('end')}
      />
      {TRAVEL_KINDS.has(block.kind) ? (
        <TravelFields block={block} onChange={props.onChange} />
      ) : null}
      {isOutdoorKind(block.kind) ? <FlexFields block={block} onChange={props.onChange} /> : null}
      <Button
        variant="ghost"
        className="col-span-2 justify-self-start sm:col-span-4"
        onClick={props.onRemove}
      >
        {en.household.remove} {en.household.activity.toLowerCase()} {props.index + 1}
      </Button>
    </fieldset>
  );
}
