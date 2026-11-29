import type { ExplainContext } from '@/ai/explainSwaps/prompt';
import { isSensitive } from '@/domain/household/sensitivity';
import { toHhmm } from '@/domain/shared/time';
import { round } from '@/domain/shared/units';
import type { SwapText } from '@/domain/templates/swapTextEn';
import type { Language } from '@/domain/templates/labels';
import type { Plan } from '../plan/buildPlan';

const hourLabel = (h: number): string => toHhmm(h * 60);

const NO_AQI = { aqi: null, band: 'unknown', dominant: 'unknown' } as const;

const airFacts = (plan: Plan): ExplainContext['air'] => ({
  ...(plan.aqi ? { aqi: plan.aqi.aqi, band: plan.aqi.band, dominant: plan.aqi.dominant } : NO_AQI),
  pm25Now: plan.pm25Now === null ? null : round(plan.pm25Now),
  cleanestHours: plan.cleanestHours.map(hourLabel),
  stillAirUntil: plan.stillUntilHour === null ? null : hourLabel(plan.stillUntilHour),
});

/** Builds the numbers-only context sent to Gemini (AI_DESIGN §4.2). All values pre-rounded. */
export const buildExplainContext = (input: {
  readonly plan: Plan;
  readonly place: string;
  readonly language: Language;
  readonly texts: ReadonlyMap<string, SwapText>;
}): ExplainContext => {
  const { plan } = input;
  return {
    language: input.language,
    place: input.place,
    air: airFacts(plan),
    members: plan.base.members.map((m) => ({
      id: m.member.id,
      nickname: m.member.nickname,
      ageBand: m.member.ageBand,
      sensitive: isSensitive(m.member),
      doseUg: round(m.dose.doseUg),
      whoDayMultiple: round(m.dose.multiple, 1),
      biggestActivity: m.biggest?.block.kind ?? 'none',
    })),
    swaps: plan.swaps.map((s) => ({
      id: s.id,
      kind: s.kind,
      memberIds: s.memberIds,
      title: input.texts.get(s.id)?.title ?? s.kind,
      doseSavedUg: round(s.impact.doseSavedUg),
      doseSavedPct: round(Math.max(0, ...s.impact.perMember.map((p) => p.dayPct))),
      co2SavedKg: round(s.impact.co2SavedKg, 1),
    })),
  };
};
