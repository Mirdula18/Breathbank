import type { ActivityKind, Block, Flex, Mode } from '../household/types';
import { defaultIntensity, defaultPlace } from './activityDefaults';

export interface BlockInput {
  readonly id: string;
  readonly kind: ActivityKind;
  readonly start: number;
  readonly end: number;
  readonly mode?: Mode;
  readonly distanceKm?: number;
  readonly flex?: Flex;
}

/** Builds a block with place and intensity defaulted from its kind (and mode for rides). */
export const makeBlock = (input: BlockInput): Block => ({
  ...input,
  place: defaultPlace(input.kind),
  intensity: defaultIntensity(input.kind, input.mode),
});

/** Returns a copy of the block with its mode changed and intensity updated. */
export const withMode = (block: Block, mode: Mode): Block => ({
  ...block,
  mode,
  intensity: defaultIntensity(block.kind, mode),
});
