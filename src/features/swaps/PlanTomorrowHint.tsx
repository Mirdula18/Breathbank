import type { JSX } from 'react';
import { en } from '@/i18n/en';
import { useUiStore } from '@/stores/ui';
import { Button } from '@/ui/Button';
import type { Plan } from '../plan/buildPlan';

/** When some of today's activities are already over, offer to plan tomorrow instead. */
export function PlanTomorrowHint({ plan }: { readonly plan: Plan }): JSX.Element | null {
  const day = useUiStore((s) => s.day);
  const setDay = useUiStore((s) => s.setDay);
  const past = plan.scenario.household.members.some((m) =>
    m.blocks.some((b) => b.start < plan.nowMinute),
  );
  if (day !== 'today' || !past) return null;
  return (
    <div className="mb-3 flex flex-wrap items-center gap-3 rounded-lg border border-line bg-bg p-3 text-sm">
      <p>{en.swaps.pastHint}</p>
      <Button
        onClick={() => {
          setDay('tomorrow');
        }}
      >
        {en.swaps.planTomorrow}
      </Button>
    </div>
  );
}
