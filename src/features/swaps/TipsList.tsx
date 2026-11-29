import { useId, type JSX } from 'react';
import { TIP_TEXT, tipsFor } from '@/domain/templates/tips';
import { en } from '@/i18n/en';
import { useSettingsStore } from '@/stores/settings';
import { Card } from '@/ui/Card';
import type { Plan } from '../plan/buildPlan';

/** Qualitative actions not counted in the dose numbers. */
export function TipsList({ plan }: { readonly plan: Plan }): JSX.Element {
  const titleId = useId();
  const language = useSettingsStore((s) => s.language);
  const hasUnderTwo = plan.scenario.household.members.some(
    (m) => m.ageBand === 'infant' || m.ageBand === 'toddler',
  );
  const tips = tipsFor({ worstBand: plan.worstBand, hasUnderTwo });
  return (
    <Card title={en.swaps.alsoTitle} titleId={titleId} level={2}>
      <p className="mb-2 text-sm text-ink-muted">{en.swaps.alsoHint}</p>
      <ul className="flex list-disc flex-col gap-1 pl-5 text-sm" lang={language}>
        {tips.map((id) => (
          <li key={id}>{TIP_TEXT[language][id]}</li>
        ))}
      </ul>
    </Card>
  );
}
