import type { JSX } from 'react';
import type { Band } from '@/domain/aqi/constants';
import { BAND_LABELS } from '@/domain/templates/labels';
import { cx } from './cx';

// Colour is never the only signal: every badge shows the band name and a distinct shape.
const STYLE: Readonly<Record<Band, { cls: string; icon: string }>> = {
  good: { cls: 'bg-band-good text-band-good-ink border-band-good-ink', icon: '●' },
  satisfactory: {
    cls: 'bg-band-satisfactory text-band-satisfactory-ink border-band-satisfactory-ink',
    icon: '◐',
  },
  moderate: { cls: 'bg-band-moderate text-band-moderate-ink border-band-moderate-ink', icon: '▲' },
  poor: { cls: 'bg-band-poor text-band-poor-ink border-band-poor-ink', icon: '◆' },
  very_poor: { cls: 'bg-band-verypoor text-band-verypoor-ink border-band-verypoor-ink', icon: '✕' },
  severe: { cls: 'bg-band-severe text-band-severe-ink border-band-severe-ink', icon: '⬢' },
};

/** CPCB band label with icon. */
export function BandBadge({
  band,
  size = 'md',
}: {
  readonly band: Band;
  readonly size?: 'sm' | 'md';
}): JSX.Element {
  const style = STYLE[band];
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 rounded-full border font-semibold whitespace-nowrap',
        size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-sm',
        style.cls,
      )}
    >
      <span aria-hidden="true">{style.icon}</span>
      {BAND_LABELS.en[band]}
    </span>
  );
}
