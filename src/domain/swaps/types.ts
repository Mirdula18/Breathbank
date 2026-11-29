import type { HourlyIndex } from '../aqi/hourlyIndex';
import type { Mode, Scenario, WindowState } from '../household/types';
import type { Ledger } from '../ledger/buildLedger';

export const SWAP_KINDS = [
  'time_shift',
  'departure_shift',
  'mode_shift',
  'carpool',
  'errand_batch',
  'move_indoors',
  'seal_windows',
  'ventilate',
  'purifier',
] as const;
export type SwapKind = (typeof SWAP_KINDS)[number];

export type Effort = 'easy' | 'some' | 'hard';

/** A serialisable description of what a swap changes. */
export type Change =
  | {
      readonly type: 'move';
      readonly memberId: string;
      readonly blockId: string;
      readonly start: number;
    }
  | {
      readonly type: 'mode';
      readonly memberId: string;
      readonly blockId: string;
      readonly mode: Mode;
    }
  | {
      readonly type: 'occupants';
      readonly memberId: string;
      readonly blockId: string;
      readonly occupants: number;
    }
  | { readonly type: 'indoors'; readonly memberId: string; readonly blockId: string }
  | {
      readonly type: 'batch';
      readonly memberId: string;
      readonly blockIds: readonly string[];
      readonly start: number;
    }
  | { readonly type: 'windows'; readonly hours: readonly number[]; readonly state: WindowState }
  | { readonly type: 'purifier'; readonly hours: readonly number[] };

export interface SwapCandidate {
  readonly id: string;
  readonly kind: SwapKind;
  readonly memberIds: readonly string[];
  /** Swaps in the same group cannot be switched on together. */
  readonly group: string;
  readonly effort: Effort;
  readonly change: Change;
}

export interface MemberImpact {
  readonly memberId: string;
  readonly doseSavedUg: number;
  /** Saving as a percentage of the member's whole-day dose. */
  readonly dayPct: number;
}

export interface SwapImpact {
  readonly perMember: readonly MemberImpact[];
  readonly doseSavedUg: number;
  readonly co2SavedKg: number;
  /** Base dose of the block being changed (µg), when the swap targets one block. */
  readonly blockDoseUg: number | null;
}

export interface Swap extends SwapCandidate {
  readonly impact: SwapImpact;
  readonly score: number;
  readonly tradeOff: boolean;
}

/** Everything a generator needs. `nowMinute` is 0 when planning tomorrow. */
export interface SwapContext {
  readonly scenario: Scenario;
  readonly outdoor: readonly (number | null)[];
  readonly hourly: readonly (HourlyIndex | null)[];
  readonly base: Ledger;
  readonly nowMinute: number;
}

export type SwapGenerator = (ctx: SwapContext) => SwapCandidate[];
