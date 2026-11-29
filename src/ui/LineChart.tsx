import type { JSX } from 'react';
import { CHART, pathFor } from './linePath';

export interface LineSeries {
  readonly key: string;
  readonly values: readonly (number | null)[];
  readonly strokeClass: string;
  readonly dashed?: boolean;
}

/** Small multi-series line chart over 24 hours. Decorative: pair with a table. */
export function LineChart(props: { readonly series: readonly LineSeries[] }): JSX.Element {
  const max = Math.max(
    1,
    ...props.series.flatMap((s) => s.values.filter((v): v is number => v !== null)),
  );
  return (
    <svg
      viewBox={`0 0 ${String(CHART.W)} ${String(CHART.H + 12)}`}
      className="h-auto w-full max-w-3xl"
      aria-hidden="true"
      focusable="false"
    >
      <line
        x1={CHART.PAD}
        x2={CHART.W - CHART.PAD}
        y1={CHART.H - CHART.PAD}
        y2={CHART.H - CHART.PAD}
        className="stroke-line"
        strokeWidth="0.5"
      />
      {props.series.map((s) => (
        <path
          key={s.key}
          d={pathFor(s.values, max)}
          fill="none"
          strokeWidth="1.5"
          strokeDasharray={s.dashed ? '4 2' : undefined}
          className={s.strokeClass}
        />
      ))}
      {[0, 6, 12, 18, 23].map((h) => (
        <text
          key={h}
          x={CHART.PAD + (h * (CHART.W - 2 * CHART.PAD)) / 23}
          y={CHART.H + 8}
          fontSize="6"
          textAnchor="middle"
          className="fill-ink-muted"
        >
          {String(h).padStart(2, '0')}:00
        </text>
      ))}
    </svg>
  );
}
