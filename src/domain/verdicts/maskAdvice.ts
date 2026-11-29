import type { Band } from '../aqi/constants';
import { bandRank } from '../aqi/subIndex';
import type { AgeBand } from '../household/types';

// Source: docs/MODELS.md §8 — NCDC (N95/N99 from Very Poor upward), US EPA (cloth/surgical inadequate).
export type MaskAdvice = 'none' | 'n95' | 'no_mask_under_2';

const VERY_POOR_RANK = bandRank('very_poor');

/** Mask advice for a band; masks are never advised for children under 2. */
export const maskAdvice = (band: Band, age: AgeBand): MaskAdvice => {
  if (bandRank(band) < VERY_POOR_RANK) return 'none';
  return age === 'infant' || age === 'toddler' ? 'no_mask_under_2' : 'n95';
};
