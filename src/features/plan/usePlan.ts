import { useEffect, useMemo, useState } from 'react';
import { useHouseholdStore } from '@/stores/household';
import { useLocationStore } from '@/stores/location';
import { useSwapStore } from '@/stores/swaps';
import { useUiStore } from '@/stores/ui';
import { buildPlan, type Plan } from './buildPlan';
import { useForecast, type Forecast } from './useForecast';

const MINUTE = 60_000;

/** The current time, updated every minute so past hours stop being swap targets. */
const useNow = (): Date => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, MINUTE);
    return () => {
      clearInterval(timer);
    };
  }, []);
  return now;
};

export interface PlanState {
  readonly plan: Plan | null;
  readonly forecast: Forecast | undefined;
  readonly status: 'idle' | 'loading' | 'error' | 'ready';
  readonly isStale: boolean;
  readonly refetch: () => void;
}

const STALE_MS = 90 * MINUTE;

const statusOf = (s: {
  hasPlace: boolean;
  pending: boolean;
  hasData: boolean;
}): PlanState['status'] => {
  if (!s.hasPlace) return 'idle';
  if (s.hasData) return 'ready';
  return s.pending ? 'loading' : 'error';
};

/** Combines live data, the household and accepted swaps into the day plan. */
export const usePlan = (): PlanState => {
  const place = useLocationStore((s) => s.place);
  const members = useHouseholdStore((s) => s.members);
  const home = useHouseholdStore((s) => s.home);
  const accepted = useSwapStore((s) => s.accepted);
  const tomorrow = useUiStore((s) => s.day === 'tomorrow');
  const now = useNow();
  const query = useForecast(place);
  const data = query.data;
  const plan = useMemo(
    () =>
      data
        ? buildPlan({
            air: data.air,
            weather: data.weather,
            scenario: { household: { members }, home },
            now,
            tomorrow,
            accepted,
          })
        : null,
    [data, members, home, now, tomorrow, accepted],
  );
  const status = statusOf({
    hasPlace: place !== null,
    pending: query.isPending,
    hasData: data !== undefined,
  });
  return {
    plan,
    forecast: data,
    status,
    isStale: data !== undefined && (query.isError || now.getTime() - data.fetchedAt > STALE_MS),
    refetch: () => {
      void query.refetch();
    },
  };
};
