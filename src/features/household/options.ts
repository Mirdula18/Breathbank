import {
  ACTIVITY_KINDS,
  AGE_BANDS,
  MODES,
  SENSITIVITIES,
  type AgeBand,
  type Sensitivity,
} from '@/domain/household/types';
import { KIND_LABELS, MODE_LABELS } from '@/domain/templates/labels';

export const AGE_LABELS: Readonly<Record<AgeBand, string>> = {
  infant: 'Under 1',
  toddler: '1–2 years',
  child_3_5: '3–5 years',
  child_6_10: '6–10 years',
  teen_11_15: '11–15 years',
  youth_16_20: '16–20 years',
  adult_21_40: '21–40 years',
  adult_41_60: '41–60 years',
  senior_61_70: '61–70 years',
  senior_71_plus: '71 or older',
};

const SENSITIVITY_LABELS: Readonly<Record<Sensitivity, string>> = {
  asthma: 'Asthma',
  copd: 'COPD',
  heart: 'Heart condition',
  pregnancy: 'Pregnancy',
};

const capitalise = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

export const AGE_OPTIONS = AGE_BANDS.map((value) => ({ value, label: AGE_LABELS[value] }));
export const KIND_OPTIONS = ACTIVITY_KINDS.filter((k) => k !== 'sleep' && k !== 'home').map(
  (value) => ({
    value,
    label: capitalise(KIND_LABELS.en[value]),
  }),
);
export const MODE_OPTIONS = MODES.map((value) => ({
  value,
  label: capitalise(MODE_LABELS.en[value]),
}));
export const SENSITIVITY_OPTIONS = SENSITIVITIES.map((value) => ({
  value,
  label: SENSITIVITY_LABELS[value],
}));

/** A fresh id for new members and activities. */
export const newId = (prefix: string): string => `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
