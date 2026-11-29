import type { JSX } from 'react';
import type { HourlyIndex } from '@/domain/aqi/hourlyIndex';
import { isSensitive } from '@/domain/household/sensitivity';
import type { Member } from '@/domain/household/types';
import { toHhmm } from '@/domain/shared/time';
import { KIND_LABELS, VERDICT_LABELS } from '@/domain/templates/labels';
import { maskAdvice } from '@/domain/verdicts/maskAdvice';
import { verdictFor, worstBand } from '@/domain/verdicts/outdoorVerdict';
import { en } from '@/i18n/en';
import { BandBadge } from '@/ui/BandBadge';

const MASK_TEXT = {
  none: '',
  n95: 'Wear a well-fitted N95 or N99 outdoors.',
  no_mask_under_2: 'No masks under 2 — keep indoors instead.',
} as const;

/** Advisory verdict for each outdoor block (MoHFW/NCDC 2024 with CPCB bands). */
export function OutdoorVerdicts(props: {
  readonly member: Member;
  readonly hourly: readonly (HourlyIndex | null)[];
}): JSX.Element {
  const outdoor = props.member.blocks.filter((b) => b.place === 'outdoor');
  if (outdoor.length === 0) return <p className="text-sm text-ink-muted">{en.ledger.noOutdoor}</p>;
  const sensitive = isSensitive(props.member);
  return (
    <ul className="flex flex-col gap-2">
      {outdoor.map((block) => {
        const band = worstBand(block, props.hourly);
        return (
          <li key={block.id} className="flex flex-wrap items-center gap-2 text-sm">
            <span className="font-medium">
              {toHhmm(block.start)}–{toHhmm(block.end)} {KIND_LABELS.en[block.kind]}
            </span>
            {band ? <BandBadge band={band} size="sm" /> : null}
            <span>{band ? VERDICT_LABELS.en[verdictFor(band, sensitive)] : '—'}</span>
            {band ? (
              <span className="text-ink-muted">
                {MASK_TEXT[maskAdvice(band, props.member.ageBand)]}
              </span>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
