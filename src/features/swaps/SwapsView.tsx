import { useId, type JSX } from 'react';
import { en } from '@/i18n/en';
import { useSettingsStore } from '@/stores/settings';
import { Card } from '@/ui/Card';
import type { Plan } from '../plan/buildPlan';
import { PlanTomorrowHint } from './PlanTomorrowHint';
import { SwapCard } from './SwapCard';
import { TipsList } from './TipsList';
import { useSwapTexts, type AiStatus } from './useSwapTexts';
import { useSwapToggle } from './useSwapToggle';

const AI_NOTE: Readonly<Record<AiStatus, string>> = {
  off: en.swaps.aiOff,
  pending: en.swaps.aiPending,
  ai: en.swaps.aiOn,
  failed: en.swaps.aiFailed,
  cooldown: en.swaps.aiCooldown,
};

/** Ranked swaps with switches, plus qualitative tips. */
export function SwapsView({ plan }: { readonly plan: Plan }): JSX.Element {
  const titleId = useId();
  const language = useSettingsStore((s) => s.language);
  const { texts, headline, status } = useSwapTexts(plan);
  const toggle = useSwapToggle(plan.accepted);
  return (
    <div className="flex flex-col gap-4">
      <Card title={en.swaps.title} titleId={titleId}>
        <p className="mb-1 text-sm">{en.swaps.intro}</p>
        <p role="status" aria-busy={status === 'pending'} className="mb-3 text-sm text-ink-muted">
          {AI_NOTE[status]}
        </p>
        {headline ? (
          <p lang={language} className="mb-3 font-medium">
            {headline}
          </p>
        ) : null}
        <PlanTomorrowHint plan={plan} />
        {plan.swaps.length === 0 ? <p>{en.swaps.none}</p> : null}
        <ul className="grid gap-3 md:grid-cols-2">
          {plan.swaps.map((swap) => {
            const text = texts.get(swap.id) ?? { title: swap.kind, why: '', fromAi: false };
            return (
              <SwapCard
                key={swap.id}
                swap={swap}
                title={text.title}
                why={text.why}
                language={language}
                on={toggle.isOn(swap)}
                blocked={toggle.isBlocked(swap)}
                onToggle={toggle.toggle(swap, text.title)}
              />
            );
          })}
        </ul>
      </Card>
      <TipsList plan={plan} />
    </div>
  );
}
