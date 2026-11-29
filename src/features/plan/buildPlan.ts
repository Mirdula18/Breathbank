import { daySlice, hourIndex, isoDate } from '@/domain/air/daySeries';
import { stillAirHours, stillUntil } from '@/domain/air/stagnation';
import type { Band } from '@/domain/aqi/constants';
import { hourlyIndex, type HourlyIndex } from '@/domain/aqi/hourlyIndex';
import { nationalAqi, type NationalAqi } from '@/domain/aqi/nationalAqi';
import { bandRank } from '@/domain/aqi/subIndex';
import type { Scenario } from '@/domain/household/types';
import { buildLedger, type Ledger } from '@/domain/ledger/buildLedger';
import { minutesOfDay } from '@/domain/shared/time';
import { applyChanges } from '@/domain/swaps/applyChange';
import { generateSwaps } from '@/domain/swaps/generateSwaps';
import type { Swap } from '@/domain/swaps/types';
import type { AirQualityData } from '@/services/openMeteo/airQuality';
import type { WeatherData } from '@/services/openMeteo/weather';

export interface PlanInput {
  readonly air: AirQualityData;
  readonly weather: WeatherData | null;
  readonly scenario: Scenario;
  readonly now: Date;
  readonly tomorrow: boolean;
  readonly accepted: readonly string[];
}

export interface Plan {
  readonly scenario: Scenario;
  readonly date: string;
  readonly nowMinute: number;
  readonly currentHour: number | null;
  readonly outdoor: readonly (number | null)[];
  readonly hourly: readonly (HourlyIndex | null)[];
  readonly aqi: NationalAqi | null;
  readonly pm25Now: number | null;
  readonly usAqiNow: number | null;
  readonly forecastHourIso: string | null;
  readonly stillUntilHour: number | null;
  readonly cleanestHours: readonly number[];
  readonly worstBand: Band | null;
  readonly base: Ledger;
  readonly swaps: readonly Swap[];
  readonly accepted: readonly Swap[];
  readonly ledger: Ledger;
}

const CLEANEST_COUNT = 3;

const cleanestHours = (outdoor: readonly (number | null)[], fromHour: number): number[] =>
  outdoor
    .map((v, h) => ({ v, h }))
    .filter((x): x is { v: number; h: number } => x.v !== null && x.h >= fromHour)
    .sort((a, b) => a.v - b.v)
    .slice(0, CLEANEST_COUNT)
    .map((x) => x.h)
    .sort((a, b) => a - b);

const worstOf = (hourly: readonly (HourlyIndex | null)[]): Band | null =>
  hourly.reduce<Band | null>(
    (w, h) => (h && (w === null || bandRank(h.band) > bandRank(w)) ? h.band : w),
    null,
  );

const NO_NOW = { aqi: null, pm25Now: null, usAqiNow: null, forecastHourIso: null } as const;

const nowFacts = (input: PlanInput) => {
  const index = hourIndex(input.air.times, isoDate(input.now), input.now.getHours());
  if (index === -1) return NO_NOW;
  const aqi = nationalAqi(input.air.series, index);
  return {
    aqi: aqi.ok ? aqi.value : null,
    pm25Now: input.air.series.pm25[index] ?? null,
    usAqiNow: input.air.usAqi[index] ?? null,
    forecastHourIso: input.air.times[index] ?? null,
  };
};

const stillFor = (weather: WeatherData | null, date: string, fromHour: number): number | null => {
  if (!weather) return null;
  const still = stillAirHours({
    boundaryLayerM: daySlice({ times: weather.times, values: weather.boundaryLayerM, date }),
    windKmh: daySlice({ times: weather.times, values: weather.windKmh, date }),
  });
  return stillUntil(still, fromHour);
};

/** Everything the UI shows for one day, derived purely from live data and the household. */
export const buildPlan = (input: PlanInput): Plan => {
  const date = isoDate(input.now, input.tomorrow ? 1 : 0);
  const nowMinute = input.tomorrow ? 0 : minutesOfDay(input.now);
  const outdoor = daySlice({ times: input.air.times, values: input.air.series.pm25, date });
  const hourly = hourlyIndex(outdoor);
  const base = buildLedger({ scenario: input.scenario, outdoor });
  const swaps = generateSwaps({ scenario: input.scenario, outdoor, hourly, base, nowMinute });
  const accepted = input.accepted.flatMap((id) => swaps.filter((s) => s.id === id));
  const ledger = buildLedger({
    scenario: applyChanges(
      input.scenario,
      accepted.map((s) => s.change),
    ),
    outdoor,
  });
  const currentHour = input.tomorrow ? null : input.now.getHours();
  return {
    scenario: input.scenario,
    date,
    nowMinute,
    currentHour,
    outdoor,
    hourly,
    ...nowFacts(input),
    stillUntilHour: stillFor(input.weather, date, currentHour ?? 0),
    cleanestHours: cleanestHours(outdoor, currentHour ?? 0),
    worstBand: worstOf(hourly),
    base,
    swaps,
    accepted,
    ledger,
  };
};
