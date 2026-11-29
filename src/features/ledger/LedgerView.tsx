import { useId, type JSX } from 'react';
import { en } from '@/i18n/en';
import { Card } from '@/ui/Card';
import type { Plan } from '../plan/buildPlan';
import { DayToggle } from './DayToggle';
import { kg, ug } from './format';
import { MemberCard } from './MemberCard';
import { PlaceLegend } from './PlaceLegend';

/** The ledger: each member's inhaled dose for the chosen day, with accepted swaps applied. */
export function LedgerView({ plan }: { readonly plan: Plan }): JSX.Element {
  const titleId = useId();
  const { ledger } = plan;
  const max = Math.max(
    1,
    ...plan.base.members.map((m) => Math.max(m.dose.doseUg, m.dose.whoDayUg)),
  );
  return (
    <Card title={en.ledger.title} titleId={titleId}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <DayToggle />
        <p className="text-sm">
          {en.ledger.household}: <strong>{ug(ledger.totals.doseUg)}</strong> · {en.ledger.co2}:{' '}
          <strong>{kg(ledger.totals.co2Kg)}</strong>
        </p>
      </div>
      {plan.accepted.length > 0 ? (
        <p className="mb-2 text-sm font-medium">{en.ledger.withSwaps}</p>
      ) : null}
      <p className="mb-3 text-sm text-ink-muted">{en.ledger.whoDayExplain}</p>
      <PlaceLegend />
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        {ledger.members.map((entry) => (
          <MemberCard key={entry.member.id} entry={entry} max={max} hourly={plan.hourly} />
        ))}
      </div>
      {ledger.members.length === 0 ? <p>{en.ledger.emptyHousehold}</p> : null}
    </Card>
  );
}
