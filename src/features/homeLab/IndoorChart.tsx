import type { JSX } from 'react';
import { round } from '@/domain/shared/units';
import { en } from '@/i18n/en';
import { DataTable } from '@/ui/DataTable';
import { LineChart } from '@/ui/LineChart';

const cell = (v: number | null): string => (v === null ? '—' : String(round(v)));

/** Indoor vs outdoor PM2.5 by hour, as a chart and an equivalent table. */
export function IndoorChart(props: {
  readonly outdoor: readonly (number | null)[];
  readonly indoor: readonly (number | null)[];
}): JSX.Element {
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="font-medium">{en.home.chartCaption}</figcaption>
      <LineChart
        series={[
          {
            key: 'outdoor',
            values: props.outdoor,
            strokeClass: 'stroke-chart-outdoor',
            dashed: true,
          },
          { key: 'indoor', values: props.indoor, strokeClass: 'stroke-chart-indoor' },
        ]}
      />
      <ul className="flex gap-4 text-sm">
        <li>— — {en.home.outdoorSeries}</li>
        <li>——— {en.home.indoorSeries}</li>
      </ul>
      <details>
        <summary className="min-h-11 cursor-pointer py-2 text-sm">{en.ledger.showTable}</summary>
        <DataTable
          caption={en.home.chartCaption}
          columns={['Hour', en.home.outdoorSeries, en.home.indoorSeries]}
          rows={props.outdoor.map((o, h) => [
            `${String(h).padStart(2, '0')}:00`,
            cell(o),
            cell(props.indoor[h] ?? null),
          ])}
        />
      </details>
    </figure>
  );
}
