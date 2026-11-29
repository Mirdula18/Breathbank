import { lazy, Suspense, type JSX } from 'react';
import { en } from '@/i18n/en';
import type { View } from '@/stores/ui';
import { AirHeader } from '../airHeader/AirHeader';
import { LedgerView } from '../ledger/LedgerView';
import { SwapsView } from '../swaps/SwapsView';
import type { Plan } from './buildPlan';
import { PlanGate } from './PlanGate';
import { usePlan } from './usePlan';

const HomeLabView = lazy(async () => ({
  default: (await import('../homeLab/HomeLabView')).HomeLabView,
}));
const SummaryView = lazy(async () => ({
  default: (await import('../summary/SummaryView')).SummaryView,
}));

const BODIES: Readonly<Record<Exclude<View, 'start'>, (plan: Plan) => JSX.Element>> = {
  ledger: (plan) => <LedgerView plan={plan} />,
  swaps: (plan) => <SwapsView plan={plan} />,
  home: (plan) => <HomeLabView plan={plan} />,
  summary: (plan) => <SummaryView plan={plan} />,
};

/** Views that need the live plan: air header plus the chosen view. */
export function PlanViews({ view }: { readonly view: Exclude<View, 'start'> }): JSX.Element {
  const state = usePlan();
  return (
    <div className="flex flex-col gap-4">
      <h1 className="sr-only">{en.views[view]}</h1>
      <PlanGate state={state}>
        {(plan) => (
          <>
            <AirHeader
              plan={plan}
              fetchedAt={state.forecast?.fetchedAt ?? 0}
              isStale={state.isStale}
            />
            <Suspense fallback={<p aria-busy="true">{en.air.loading}</p>}>
              {BODIES[view](plan)}
            </Suspense>
          </>
        )}
      </PlanGate>
    </div>
  );
}
