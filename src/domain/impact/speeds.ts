import type { Mode } from '../household/types';

// Source: docs/MODELS.md §9. Illustrative door-to-door speeds in km/h, including access.
const SPEED_KMH: Readonly<Record<Mode, number>> = {
  walk: 5,
  cycle: 12,
  two_wheeler: 25,
  auto_cng: 20,
  bus: 15,
  bus_ac: 15,
  car_petrol: 22,
  car_diesel: 22,
  car_ac_recirc: 22,
  metro: 30,
};

const ROUND_TO_MIN = 5;

/** Travel time in whole minutes (rounded up to 5) for a distance by a mode. */
export const travelMinutes = (distanceKm: number, mode: Mode): number =>
  Math.max(
    ROUND_TO_MIN,
    Math.ceil(((distanceKm / SPEED_KMH[mode]) * 60) / ROUND_TO_MIN) * ROUND_TO_MIN,
  );
