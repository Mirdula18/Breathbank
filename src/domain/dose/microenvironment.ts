import type { Block, Mode, Place } from '../household/types';

// Source: docs/MODELS.md §4. Illustrative defaults, labelled as such in the UI.

/** Multiplier on outdoor PM2.5 while travelling by each mode. */
export const TRANSIT_FACTOR: Readonly<Record<Mode, number>> = {
  walk: 1.1,
  cycle: 1.1,
  two_wheeler: 1.2,
  auto_cng: 1.3,
  bus: 1.1,
  bus_ac: 0.8,
  car_petrol: 1.0,
  car_diesel: 1.0,
  car_ac_recirc: 0.6,
  metro: 0.6,
};

/** Indoor/outdoor ratio for offices and schools with and without air filtration. */
export const BUILDING_FACTOR = { filtered: 0.35, unfiltered: 0.65 } as const;

/** Hourly concentrations a member can be exposed to (µg/m³), index = hour of day. */
export interface Environment {
  readonly outdoor: readonly (number | null)[];
  readonly home: readonly (number | null)[];
  readonly buildingFiltered: boolean;
}

type Resolver = (
  block: Block,
  hourValue: { outdoor: number | null; home: number | null; filtered: boolean },
) => number | null;

const scale = (value: number | null, factor: number): number | null =>
  value === null ? null : value * factor;

const RESOLVERS: Readonly<Record<Place, Resolver>> = {
  outdoor: (_b, v) => v.outdoor,
  home: (_b, v) => v.home,
  transit: (b, v) => scale(v.outdoor, b.mode ? TRANSIT_FACTOR[b.mode] : 1),
  indoor_other: (_b, v) =>
    scale(v.outdoor, v.filtered ? BUILDING_FACTOR.filtered : BUILDING_FACTOR.unfiltered),
};

/** PM2.5 (µg/m³) the member breathes during `hour` of this block, or null when unknown. */
export const concentrationFor = (block: Block, env: Environment, hour: number): number | null =>
  RESOLVERS[block.place](block, {
    outdoor: env.outdoor[hour] ?? null,
    home: env.home[hour] ?? null,
    filtered: env.buildingFiltered,
  });
