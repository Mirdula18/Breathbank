import type { Block } from '../household/types';
import { EMISSION_FACTORS } from './emissionFactors';

/** Kilometres travelled for a block: rides are one leg; errands are a round trip unless batched. */
export const tripKm = (block: Block): number => {
  const distance = block.distanceKm ?? 0;
  return block.kind === 'errand' && !block.batched ? distance * 2 : distance;
};

/** CO₂ in kg attributable to one person for this block (0 when no mode or distance). */
export const blockCo2Kg = (block: Block): number => {
  if (!block.mode) return 0;
  const factor = EMISSION_FACTORS[block.mode];
  const share = factor.basis === 'vehicle' ? 1 / (block.occupants ?? 1) : 1;
  return factor.kgPerKm * tripKm(block) * share;
};
