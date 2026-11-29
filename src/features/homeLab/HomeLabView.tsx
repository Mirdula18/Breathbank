import { useId, type JSX } from 'react';
import { en } from '@/i18n/en';
import { useHouseholdStore } from '@/stores/household';
import { Card } from '@/ui/Card';
import type { Plan } from '../plan/buildPlan';
import { HomeInputs } from './HomeInputs';
import { IndoorChart } from './IndoorChart';
import { ScheduleEditor } from './ScheduleEditor';
import { SizingNote } from './SizingNote';

/** Home Air Lab: edit the room and schedule, see estimated indoor PM2.5 update live. */
export function HomeLabView({ plan }: { readonly plan: Plan }): JSX.Element {
  const titleId = useId();
  const home = useHouseholdStore((s) => s.home);
  const setHome = useHouseholdStore((s) => s.setHome);
  return (
    <Card title={en.home.title} titleId={titleId}>
      <p className="mb-3 text-sm">{en.home.intro}</p>
      <div className="flex flex-col gap-4">
        <HomeInputs home={home} onChange={setHome} />
        <ScheduleEditor home={home} onChange={setHome} />
        <IndoorChart outdoor={plan.outdoor} indoor={plan.ledger.homeIndoor} />
        {plan.accepted.length > 0 ? <p className="text-sm">{en.ledger.withSwaps}</p> : null}
        <SizingNote home={home} indoor={plan.ledger.homeIndoor} outdoor={plan.outdoor} />
        <p className="text-sm">{en.home.plants}</p>
        <p className="text-sm text-ink-muted">{en.home.model}</p>
      </div>
    </Card>
  );
}
