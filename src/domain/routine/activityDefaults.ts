import type { ActivityKind, Intensity, Mode, Place } from '../household/types';

// Source: docs/MODELS.md §3 (default intensity by activity kind) and §4 (places).

interface KindDefaults {
  readonly place: Place;
  readonly intensity: Intensity;
}

const DEFAULTS: Readonly<Record<ActivityKind, KindDefaults>> = {
  sleep: { place: 'home', intensity: 'sleep' },
  home: { place: 'home', intensity: 'sedentary' },
  chores: { place: 'home', intensity: 'light' },
  office: { place: 'indoor_other', intensity: 'sedentary' },
  school: { place: 'indoor_other', intensity: 'sedentary' },
  ride: { place: 'transit', intensity: 'sedentary' },
  errand: { place: 'outdoor', intensity: 'light' },
  walk: { place: 'outdoor', intensity: 'light' },
  play_light: { place: 'outdoor', intensity: 'light' },
  brisk_walk: { place: 'outdoor', intensity: 'moderate' },
  cycle: { place: 'outdoor', intensity: 'moderate' },
  yoga_outdoor: { place: 'outdoor', intensity: 'moderate' },
  sport: { place: 'outdoor', intensity: 'high' },
  run: { place: 'outdoor', intensity: 'high' },
  play_active: { place: 'outdoor', intensity: 'high' },
};

/** Breathing effort while travelling by a mode (walking and cycling are active). */
const MODE_INTENSITY: Readonly<Record<Mode, Intensity>> = {
  walk: 'light',
  cycle: 'moderate',
  two_wheeler: 'sedentary',
  auto_cng: 'sedentary',
  bus: 'sedentary',
  bus_ac: 'sedentary',
  car_petrol: 'sedentary',
  car_diesel: 'sedentary',
  car_ac_recirc: 'sedentary',
  metro: 'sedentary',
};

/** Default place for an activity kind. */
export const defaultPlace = (kind: ActivityKind): Place => DEFAULTS[kind].place;

/** Default intensity for an activity kind, using the mode for rides. */
export const defaultIntensity = (kind: ActivityKind, mode?: Mode): Intensity =>
  kind === 'ride' && mode ? MODE_INTENSITY[mode] : DEFAULTS[kind].intensity;

/** True for activities that happen outdoors and could move to a cleaner hour. */
export const isOutdoorKind = (kind: ActivityKind): boolean => DEFAULTS[kind].place === 'outdoor';
