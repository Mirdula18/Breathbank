import { round } from '@/domain/shared/units';

/** "1,234 µg" with Indian digit grouping. */
export const ug = (value: number): string =>
  `${new Intl.NumberFormat('en-IN').format(round(value))} µg`;

/** "6.2×" */
export const times = (value: number): string => `${round(value, 1).toFixed(1)}×`;

/** "1.8 kg" */
export const kg = (value: number): string => `${round(value, 1).toFixed(1)} kg`;
