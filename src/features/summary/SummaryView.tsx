import { useId, useMemo, type JSX } from 'react';
import { swapText } from '@/domain/templates/swapText';
import { en } from '@/i18n/en';
import { useLocationStore } from '@/stores/location';
import { Card } from '@/ui/Card';
import { kg, ug } from '../ledger/format';
import type { Plan } from '../plan/buildPlan';
import { buildIcs, calendarItems } from './ics';
import { SummaryActions } from './SummaryActions';
import { summaryText } from './summaryText';

function Totals({
  label,
  ledger,
}: {
  readonly label: string;
  readonly ledger: Plan['ledger'];
}): JSX.Element {
  return (
    <div className="rounded-lg border border-line p-3">
      <h3 className="text-sm font-semibold">{label}</h3>
      <p className="text-xl font-bold">{ug(ledger.totals.doseUg)}</p>
      <p className="text-sm">CO₂ {kg(ledger.totals.co2Kg)}</p>
    </div>
  );
}

/** Before/after totals, accepted swaps and export actions. */
export function SummaryView({ plan }: { readonly plan: Plan }): JSX.Element {
  const titleId = useId();
  const place = useLocationStore((s) => s.place?.name ?? '');
  const accepted = useMemo(
    () =>
      plan.accepted.map((swap) => ({
        swap,
        title: swapText(swap, {
          scenario: plan.scenario,
          outdoor: plan.outdoor,
          hourly: plan.hourly,
          language: 'en',
        }).title,
      })),
    [plan],
  );
  const items = calendarItems(accepted, plan.scenario);
  const text = summaryText({
    place,
    date: plan.date,
    before: plan.base,
    after: plan.ledger,
    titles: accepted.map((a) => a.title),
  });
  return (
    <Card title={`${en.summary.title} — ${plan.date}`} titleId={titleId}>
      <div className="mb-4 grid gap-3 sm:grid-cols-2">
        <Totals label={en.summary.before} ledger={plan.base} />
        <Totals label={en.summary.after} ledger={plan.ledger} />
      </div>
      <h3 className="mb-2 font-semibold">{en.summary.accepted}</h3>
      {accepted.length === 0 ? <p className="mb-3 text-sm">{en.summary.noneAccepted}</p> : null}
      <ul className="mb-4 flex list-disc flex-col gap-1 pl-5 text-sm">
        {accepted.map((a) => (
          <li key={a.swap.id}>{a.title}</li>
        ))}
      </ul>
      <SummaryActions
        text={text}
        ics={items.length > 0 ? buildIcs(items, plan.date) : null}
        date={plan.date}
      />
      <p className="mt-3 text-xs text-ink-muted">{en.source.line}.</p>
    </Card>
  );
}
