import type { Mode } from '../household/types';

// Source: docs/MODELS.md §9.
// Vehicle-km factors: India GHG Program (WRI India, TERI, CII), India Specific Road
// Transport Emission Factors (2015). Passenger-km factors for bus and metro: TERI,
// "Per passenger emission in Delhi — different modes" (metro incl. renewables).

type FactorBasis = 'vehicle' | 'passenger' | 'none';

export interface EmissionFactor {
  readonly kgPerKm: number;
  readonly basis: FactorBasis;
}

export const EMISSION_FACTORS: Readonly<Record<Mode, EmissionFactor>> = {
  walk: { kgPerKm: 0, basis: 'none' },
  cycle: { kgPerKm: 0, basis: 'none' },
  two_wheeler: { kgPerKm: 0.0325, basis: 'vehicle' },
  auto_cng: { kgPerKm: 0.10768, basis: 'vehicle' },
  car_petrol: { kgPerKm: 0.13, basis: 'vehicle' },
  car_ac_recirc: { kgPerKm: 0.13, basis: 'vehicle' },
  car_diesel: { kgPerKm: 0.131, basis: 'vehicle' },
  bus: { kgPerKm: 0.02187, basis: 'passenger' },
  bus_ac: { kgPerKm: 0.03359, basis: 'passenger' },
  metro: { kgPerKm: 0.02929, basis: 'passenger' },
};

/** Modes whose emissions are shared between occupants (car-pooling applies). */
export const CAR_MODES: ReadonlySet<Mode> = new Set(['car_petrol', 'car_diesel', 'car_ac_recirc']);
