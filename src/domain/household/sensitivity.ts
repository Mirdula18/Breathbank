import type { AgeBand, Member } from './types';

const SENSITIVE_AGES: ReadonlySet<AgeBand> = new Set([
  'infant',
  'toddler',
  'child_3_5',
  'child_6_10',
  'senior_61_70',
  'senior_71_plus',
]);

/** True for children ≤ 10, seniors 61+, or anyone with a listed sensitivity (MODELS §7–§8). */
export const isSensitive = (member: Pick<Member, 'ageBand' | 'sensitivities'>): boolean =>
  SENSITIVE_AGES.has(member.ageBand) || member.sensitivities.length > 0;
