import { useId, type JSX } from 'react';
import type { Place } from '@/domain/household/types';
import { PATTERN_PATH, PLACE_FILL } from './placeStyles';

export interface BarSegment {
  readonly key: string;
  readonly place: Place;
  readonly value: number;
}

const offsets = (
  segments: readonly BarSegment[],
  scale: number,
): { segment: BarSegment; x: number; width: number }[] => {
  const result: { segment: BarSegment; x: number; width: number }[] = [];
  let x = 0;
  for (const segment of segments) {
    const width = segment.value * scale;
    result.push({ segment, x, width });
    x += width;
  }
  return result;
};

function Patterns({ id }: { readonly id: string }): JSX.Element {
  return (
    <defs>
      {(Object.keys(PATTERN_PATH) as Place[]).map((place) => (
        <pattern
          key={place}
          id={`${id}-${place}`}
          width="4"
          height="4"
          patternUnits="userSpaceOnUse"
        >
          <rect width="4" height="4" className={PLACE_FILL[place]} />
          {PATTERN_PATH[place] ? (
            <path
              d={PATTERN_PATH[place]}
              stroke="currentColor"
              strokeWidth="0.6"
              className="text-bg"
            />
          ) : null}
        </pattern>
      ))}
    </defs>
  );
}

/** Horizontal stacked bar with a reference marker (e.g. the WHO-day). Decorative: pair with a table. */
export function StackedBar(props: {
  readonly segments: readonly BarSegment[];
  readonly max: number;
  readonly marker?: number;
}): JSX.Element {
  const id = useId().replace(/[^a-zA-Z0-9-]/g, '');
  const scale = props.max > 0 ? 100 / props.max : 0;
  return (
    <svg
      viewBox="0 0 100 12"
      preserveAspectRatio="none"
      className="h-8 w-full"
      aria-hidden="true"
      focusable="false"
    >
      <Patterns id={id} />
      <rect width="100" height="12" className="fill-surface-2" />
      {offsets(props.segments, scale).map(({ segment, x, width }) => (
        <rect
          key={segment.key}
          x={x}
          y="1"
          width={width}
          height="10"
          fill={`url(#${id}-${segment.place})`}
        />
      ))}
      {props.marker === undefined ? null : (
        <line
          x1={props.marker * scale}
          x2={props.marker * scale}
          y1="0"
          y2="12"
          strokeWidth="0.8"
          className="stroke-ink"
        />
      )}
    </svg>
  );
}
