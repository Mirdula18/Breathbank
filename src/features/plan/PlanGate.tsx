import type { JSX, ReactNode } from 'react';
import { en } from '@/i18n/en';
import { Button } from '@/ui/Button';
import type { Plan } from './buildPlan';
import type { PlanState } from './usePlan';

/** Shows loading and error states until a plan exists, then renders the children with it. */
export function PlanGate(props: {
  readonly state: PlanState;
  readonly children: (plan: Plan) => ReactNode;
}): JSX.Element {
  const { state } = props;
  if (state.plan) return <>{props.children(state.plan)}</>;
  if (state.status === 'loading' || state.status === 'idle') {
    return (
      <p aria-busy="true" className="rounded-xl border border-line bg-surface p-4">
        {en.air.loading}
      </p>
    );
  }
  return (
    <div role="alert" className="rounded-xl border border-danger bg-surface p-4">
      <p className="mb-2 font-semibold">{en.air.error}</p>
      <Button onClick={state.refetch}>{en.air.retry}</Button>
    </div>
  );
}
