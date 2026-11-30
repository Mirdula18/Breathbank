// Core household, routine and home types. Source: docs/PRD.md §6 US-2, docs/MODELS.md §3–§6.

export const AGE_BANDS = [
  'infant',
  'toddler',
  'child_3_5',
  'child_6_10',
  'teen_11_15',
  'youth_16_20',
  'adult_21_40',
  'adult_41_60',
  'senior_61_70',
  'senior_71_plus',
] as const;
export type AgeBand = (typeof AGE_BANDS)[number];

export const SENSITIVITIES = ['asthma', 'copd', 'heart', 'pregnancy'] as const;
export type Sensitivity = (typeof SENSITIVITIES)[number];

export const INTENSITIES = ['sleep', 'sedentary', 'light', 'moderate', 'high'] as const;
export type Intensity = (typeof INTENSITIES)[number];

export const PLACES = ['home', 'indoor_other', 'outdoor', 'transit'] as const;
export type Place = (typeof PLACES)[number];

export const ACTIVITY_KINDS = [
  'sleep',
  'home',
  'office',
  'school',
  'ride',
  'chores',
  'errand',
  'walk',
  'brisk_walk',
  'cycle',
  'yoga_outdoor',
  'sport',
  'run',
  'play_light',
  'play_active',
] as const;
export type ActivityKind = (typeof ACTIVITY_KINDS)[number];

export const MODES = [
  'walk',
  'cycle',
  'two_wheeler',
  'auto_cng',
  'bus',
  'bus_ac',
  'car_petrol',
  'car_diesel',
  'car_ac_recirc',
  'metro',
] as const;
export type Mode = (typeof MODES)[number];

export const WINDOW_STATES = ['sealed', 'normal', 'open'] as const;
export type WindowState = (typeof WINDOW_STATES)[number];

/** Allowed start range (minutes after midnight) for moving a block. */
export interface Flex {
  readonly earliest: number;
  readonly latest: number;
}

/** One activity in a member's day. Times are minutes after midnight, end exclusive. */
export interface Block {
  readonly id: string;
  readonly kind: ActivityKind;
  readonly start: number;
  readonly end: number;
  readonly place: Place;
  readonly intensity: Intensity;
  readonly mode?: Mode;
  readonly distanceKm?: number;
  readonly occupants?: number;
  readonly batched?: boolean;
  readonly flex?: Flex;
}

export interface Member {
  readonly id: string;
  readonly nickname: string;
  readonly ageBand: AgeBand;
  readonly sensitivities: readonly Sensitivity[];
  readonly blocks: readonly Block[];
  readonly feasibleModes: readonly Mode[];
  readonly buildingFiltered: boolean;
}

interface Household {
  readonly members: readonly Member[];
}

export interface Home {
  readonly areaM2: number;
  readonly ceilingM: number;
  /** Rated clean-air delivery rate in m³/h; 0 when there is no purifier. */
  readonly purifierCadrM3h: number;
  /** Window state for each hour 0–23. */
  readonly windows: readonly WindowState[];
  /** Purifier on/off for each hour 0–23. */
  readonly purifierOn: readonly boolean[];
}

/** Everything a ledger is computed from, apart from the air. */
export interface Scenario {
  readonly household: Household;
  readonly home: Home;
}
