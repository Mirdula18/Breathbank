import type { Home } from '../household/types';
import { FT2_PER_M2, m3hToCfm } from '../shared/units';
import { CADR_PER_FT2 } from './constants';

export interface PurifierCheck {
  readonly hasPurifier: boolean;
  readonly requiredCfm: number;
  readonly ratedCfm: number;
  readonly shortByCfm: number;
  readonly passes: boolean;
  /** Air changes per hour delivered by the purifier alone. */
  readonly ach: number;
}

/** Sizing check against the 2/3 rule, plus purifier air changes per hour. */
export const purifierCheck = (
  home: Pick<Home, 'areaM2' | 'ceilingM' | 'purifierCadrM3h'>,
): PurifierCheck => {
  const requiredCfm = home.areaM2 * FT2_PER_M2 * CADR_PER_FT2;
  const ratedCfm = m3hToCfm(home.purifierCadrM3h);
  return {
    hasPurifier: home.purifierCadrM3h > 0,
    requiredCfm,
    ratedCfm,
    shortByCfm: Math.max(0, requiredCfm - ratedCfm),
    passes: ratedCfm >= requiredCfm,
    ach: home.purifierCadrM3h / (home.areaM2 * home.ceilingM),
  };
};
