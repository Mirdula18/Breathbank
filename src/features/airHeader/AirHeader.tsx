import { useId, type JSX } from 'react';
import { formatHour } from '@/domain/shared/time';
import { round } from '@/domain/shared/units';
import { en } from '@/i18n/en';
import { useLocationStore } from '@/stores/location';
import { BandBadge } from '@/ui/BandBadge';
import { Card } from '@/ui/Card';
import { DataTable } from '@/ui/DataTable';
import { HourStrip } from '@/ui/HourStrip';
import type { Plan } from '../plan/buildPlan';
import { DataSource } from './DataSource';

const POLLUTANT_NAMES = {
  pm25: 'PM2.5',
  pm10: 'PM10',
  no2: 'NO₂',
  so2: 'SO₂',
  o3: 'O₃',
  co: 'CO',
} as const;

function Stat({ label, value }: { readonly label: string; readonly value: string }): JSX.Element {
  return (
    <div>
      <dt className="text-sm text-ink-muted">{label}</dt>
      <dd className="text-lg font-semibold">{value}</dd>
    </div>
  );
}

const hourlyRows = (plan: Plan): string[][] =>
  plan.outdoor.map((v, h) => [
    `${String(h).padStart(2, '0')}:00`,
    v === null ? '—' : String(round(v)),
    plan.hourly[h]?.band ?? '—',
  ]);

function AirStats({ plan }: { readonly plan: Plan }): JSX.Element {
  const value = (v: number | null, unit = ''): string =>
    v === null ? '—' : `${String(round(v))}${unit}`;
  return (
    <>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div>
          <dt className="text-sm text-ink-muted">{en.air.aqiLabel}</dt>
          <dd className="flex items-center gap-2 text-2xl font-bold">
            {plan.aqi ? plan.aqi.aqi : '—'}
            {plan.aqi ? <BandBadge band={plan.aqi.band} /> : null}
          </dd>
        </div>
        <Stat label={en.air.dominant} value={plan.aqi ? POLLUTANT_NAMES[plan.aqi.dominant] : '—'} />
        <Stat label={en.air.pm25Now} value={value(plan.pm25Now, ' µg/m³')} />
        <Stat label={en.air.usAqi} value={value(plan.usAqiNow)} />
      </dl>
      {plan.aqi ? null : <p className="mt-2 text-sm">{en.air.notComputable}</p>}
      {plan.stillUntilHour === null ? null : (
        <p className="mt-2 text-sm">
          {en.air.stillAir} {formatHour(plan.stillUntilHour)}.
        </p>
      )}
    </>
  );
}

/** Live air summary: CPCB AQI (estimated), band, dominant pollutant, hourly strip and provenance. */
export function AirHeader(props: {
  readonly plan: Plan;
  readonly fetchedAt: number;
  readonly isStale: boolean;
}): JSX.Element {
  const { plan } = props;
  const titleId = useId();
  const place = useLocationStore((s) => s.place);
  return (
    <Card title={`${en.air.title} — ${place?.name ?? ''}`} titleId={titleId}>
      <AirStats plan={plan} />
      <p className="mt-3 text-sm font-medium">{en.air.hourly}</p>
      <HourStrip hourly={plan.hourly} currentHour={plan.currentHour} />
      <details className="mt-1">
        <summary className="min-h-11 cursor-pointer py-2 text-sm">{en.air.showTable}</summary>
        <DataTable
          caption={en.air.hourly}
          columns={['Hour', 'PM2.5 µg/m³', 'Band']}
          rows={hourlyRows(plan)}
        />
      </details>
      <DataSource
        forecastHourIso={plan.forecastHourIso}
        fetchedAt={props.fetchedAt}
        isStale={props.isStale}
      />
    </Card>
  );
}
