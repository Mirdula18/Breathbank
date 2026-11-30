import { bandRank } from '../aqi/subIndex';
import type { Band } from '../aqi/constants';
import type { HourlyIndex } from '../aqi/hourlyIndex';
import { hourShares } from '../dose/slots';
import type { Block } from '../household/types';

// Source: docs/MODELS.md §8 — CPCB bands with the MoHFW/NCDC 2024 advisory.
export type Verdict = 'go' | 'go_light' | 'limit' | 'prefer_clean' | 'avoid' | 'stay_in';

const TABLE: Readonly<Record<Band, readonly [general: Verdict, sensitive: Verdict]>> = {
  good: ['go', 'go'],
  satisfactory: ['go', 'go'],
  moderate: ['go', 'go_light'],
  poor: ['limit', 'prefer_clean'],
  very_poor: ['avoid', 'stay_in'],
  severe: ['stay_in', 'stay_in'],
};

/** Outdoor-activity verdict for a band and whether the person is sensitive. */
export const verdictFor = (band: Band, sensitive: boolean): Verdict =>
  TABLE[band][sensitive ? 1 : 0];

/** Worst indicative band across the hours a block covers, or null when no hour is known. */
export const worstBand = (
  block: Pick<Block, 'start' | 'end'>,
  hourly: readonly (HourlyIndex | null)[],
): Band | null =>
  hourShares(block)
    .map(({ hour }) => hourly[hour]?.band ?? null)
    .reduce<Band | null>((worst, band) => {
      if (band === null) return worst;
      return worst === null || bandRank(band) > bandRank(worst) ? band : worst;
    }, null);
