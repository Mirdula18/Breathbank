import { useId, type JSX } from 'react';
import type { HourlyIndex } from '@/domain/aqi/hourlyIndex';
import type { MemberLedger } from '@/domain/ledger/buildLedger';
import { toHhmm } from '@/domain/shared/time';
import { KIND_LABELS } from '@/domain/templates/labels';
import { en } from '@/i18n/en';
import { DataTable } from '@/ui/DataTable';
import { StackedBar } from '@/ui/StackedBar';
import { AGE_LABELS } from '../household/options';
import { kg, times, ug } from './format';
import { OutdoorVerdicts } from './OutdoorVerdicts';

const blockRows = (entry: MemberLedger): string[][] =>
  entry.dose.blocks.map((b) => [
    `${toHhmm(b.block.start)}–${toHhmm(b.block.end)}`,
    KIND_LABELS.en[b.block.kind],
    en.places[b.block.place],
    ug(b.doseUg),
  ]);

function Totals({ entry }: { readonly entry: MemberLedger }): JSX.Element {
  return (
    <p className="flex flex-wrap gap-x-4 text-sm">
      <span>
        {en.ledger.dose}: <strong>{ug(entry.dose.doseUg)}</strong>
      </span>
      <span>
        <strong>{times(entry.dose.multiple)}</strong> WHO-day
      </span>
      <span>
        {en.ledger.co2}: <strong>{kg(entry.co2Kg)}</strong>
      </span>
    </p>
  );
}

/** One member's ledger: totals, stacked bar against the WHO-day, verdicts and a data table. */
export function MemberCard(props: {
  readonly entry: MemberLedger;
  readonly max: number;
  readonly hourly: readonly (HourlyIndex | null)[];
}): JSX.Element {
  const { entry } = props;
  const titleId = useId();
  const { member, dose } = entry;
  const biggest = entry.biggest;
  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col gap-2 rounded-xl border border-line bg-bg p-4"
    >
      <h3 id={titleId} className="text-lg font-semibold">
        {member.nickname}{' '}
        <span className="text-sm font-normal text-ink-muted">({AGE_LABELS[member.ageBand]})</span>
      </h3>
      <Totals entry={entry} />
      <StackedBar
        segments={dose.blocks.map((b) => ({
          key: b.block.id,
          place: b.block.place,
          value: b.doseUg,
        }))}
        max={props.max}
        marker={dose.whoDayUg}
      />
      {biggest ? (
        <p className="text-sm">
          {en.ledger.biggest}: {KIND_LABELS.en[biggest.block.kind]} {toHhmm(biggest.block.start)}–
          {toHhmm(biggest.block.end)} ({ug(biggest.doseUg)})
        </p>
      ) : null}
      {dose.partial ? <p className="text-sm text-ink-muted">{en.ledger.partial}</p> : null}
      <OutdoorVerdicts member={member} hourly={props.hourly} />
      <details>
        <summary className="min-h-11 cursor-pointer py-2 text-sm">{en.ledger.showTable}</summary>
        <DataTable
          caption={`${member.nickname}: ${en.ledger.dose}`}
          columns={['Time', 'Activity', 'Place', 'Dose']}
          rows={blockRows(entry)}
        />
      </details>
    </section>
  );
}
