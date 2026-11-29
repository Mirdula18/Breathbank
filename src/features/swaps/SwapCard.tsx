import { useId, type JSX } from 'react';
import type { Swap } from '@/domain/swaps/types';
import { en } from '@/i18n/en';
import { cx } from '@/ui/cx';
import { Switch } from '@/ui/Switch';
import { ImpactLine } from './ImpactLine';

function Tags({ swap }: { readonly swap: Swap }): JSX.Element {
  return (
    <p className="flex flex-wrap gap-2 text-xs">
      <span className="rounded-full border border-line px-2 py-0.5">
        {en.swaps.effort[swap.effort]}
      </span>
      {swap.tradeOff ? (
        <span
          className="rounded-full border border-danger px-2 py-0.5 font-semibold text-danger"
          title={en.swaps.tradeOffHint}
        >
          {en.swaps.tradeOff}: {en.swaps.tradeOffHint}
        </span>
      ) : null}
    </p>
  );
}

function MethodNote(): JSX.Element {
  return (
    <details>
      <summary className="min-h-11 cursor-pointer py-2 text-sm">{en.swaps.how}</summary>
      <p className="text-sm text-ink-muted">{en.swaps.howText}</p>
    </details>
  );
}

/** One swap: switch, reason, impact, effort, trade-off flag and method disclosure. */
export function SwapCard(props: {
  readonly swap: Swap;
  readonly title: string;
  readonly why: string;
  readonly language: 'en' | 'hi';
  readonly on: boolean;
  readonly blocked: boolean;
  readonly onToggle: (on: boolean) => void;
}): JSX.Element {
  const { swap } = props;
  const titleId = useId();
  const blockedId = useId();
  return (
    <li
      className={cx(
        'flex flex-col gap-2 rounded-xl border bg-bg p-4',
        props.on ? 'border-accent' : 'border-line',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <h3 id={titleId} lang={props.language} className="font-semibold">
          {props.title}
        </h3>
        <Switch
          checked={props.on}
          onChange={props.onToggle}
          label={props.title}
          disabled={props.blocked}
          {...(props.blocked ? { describedBy: blockedId } : {})}
        />
      </div>
      <p lang={props.language} className="text-sm">
        {props.why}
      </p>
      <ImpactLine swap={swap} />
      <Tags swap={swap} />
      {props.blocked ? (
        <p id={blockedId} className="text-sm text-ink-muted">
          {en.swaps.conflict}
        </p>
      ) : null}
      <MethodNote />
    </li>
  );
}
