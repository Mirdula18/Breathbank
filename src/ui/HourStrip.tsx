import type { JSX } from 'react';
import type { HourlyIndex } from '@/domain/aqi/hourlyIndex';
import { BAND_FILL } from './bandStyles';

/** 24 coloured cells for the indicative hourly index, with the current hour outlined. Decorative. */
export function HourStrip(props: {
  readonly hourly: readonly (HourlyIndex | null)[];
  readonly currentHour: number | null;
}): JSX.Element {
  return (
    <svg
      viewBox="0 0 240 24"
      className="h-auto w-full max-w-3xl"
      aria-hidden="true"
      focusable="false"
    >
      {props.hourly.map((h, i) => (
        <rect
          key={i}
          x={i * 10 + 0.5}
          y="2"
          width="9"
          height="16"
          rx="1.5"
          className={h ? BAND_FILL[h.band] : 'fill-surface-2'}
        />
      ))}
      {props.currentHour === null ? null : (
        <rect
          x={props.currentHour * 10}
          y="0.5"
          width="10"
          height="19"
          fill="none"
          strokeWidth="1.2"
          className="stroke-ink"
        />
      )}
      {[0, 6, 12, 18].map((h) => (
        <text key={h} x={h * 10 + 1} y="23.5" fontSize="4.5" className="fill-ink-muted">
          {String(h).padStart(2, '0')}
        </text>
      ))}
    </svg>
  );
}
