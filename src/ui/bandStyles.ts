import type { Band } from '@/domain/aqi/constants';

/** Fill class for a band (charts). */
export const BAND_FILL: Readonly<Record<Band, string>> = {
  good: 'fill-band-good',
  satisfactory: 'fill-band-satisfactory',
  moderate: 'fill-band-moderate',
  poor: 'fill-band-poor',
  very_poor: 'fill-band-verypoor',
  severe: 'fill-band-severe',
};
