import type { SelectedPlace } from '@/stores/location';
import type { SampleHousehold } from './sampleKit';
import { das, kumar, sharma, verma } from './samplesNorth';
import { ananya, ishita, rohan } from './samplesSouthWest';

export const SAMPLE_HOUSEHOLDS: readonly SampleHousehold[] = [
  sharma,
  rohan,
  verma,
  ishita,
  ananya,
  kumar,
  das,
];

/** Quick-pick cities across India's regions. */
export const QUICK_PICKS: readonly SelectedPlace[] = [
  sharma.place,
  rohan.place,
  ishita.place,
  { name: 'Chennai', region: 'Tamil Nadu', latitude: 13.08, longitude: 80.27 },
  ananya.place,
  verma.place,
  kumar.place,
  das.place,
];
