import { at } from '../shared/arrays';
import { isSensitive } from '../household/sensitivity';
import { buildLedger, type Ledger } from '../ledger/buildLedger';
import { applyChange } from './applyChange';
import type {
  Change,
  Effort,
  MemberImpact,
  Swap,
  SwapCandidate,
  SwapContext,
  SwapImpact,
} from './types';

// Source: docs/MODELS.md §7 (ranking score).
const SENSITIVE_WEIGHT = 1.5;
const CO2_WEIGHT = 0.05;
const EFFORT_FACTOR: Readonly<Record<Effort, number>> = { easy: 1, some: 0.85, hard: 0.7 };
const DOSE_EPSILON_UG = 0.5;
const CO2_EPSILON_KG = 0.01;

const targetBlock = (change: Change): { memberId: string; blockId: string } | null =>
  'blockId' in change ? { memberId: change.memberId, blockId: change.blockId } : null;

const blockDoseOf = (base: Ledger, change: Change): number | null => {
  const target = targetBlock(change);
  if (!target) return null;
  const member = base.members.find((m) => m.member.id === target.memberId);
  return member?.dose.blocks.find((b) => b.block.id === target.blockId)?.doseUg ?? null;
};

const memberImpacts = (base: Ledger, after: Ledger): MemberImpact[] =>
  base.members.map((m, i) => {
    const saved = m.dose.doseUg - at(after.members, i).dose.doseUg;
    return {
      memberId: m.member.id,
      doseSavedUg: saved,
      dayPct: m.dose.doseUg > 0 ? (saved / m.dose.doseUg) * 100 : 0,
    };
  });

/** Impact of one candidate: the full ledger re-run with the change applied, minus the base. */
const impactOf = (ctx: SwapContext, candidate: SwapCandidate): SwapImpact => {
  const after = buildLedger({
    scenario: applyChange(ctx.scenario, candidate.change),
    outdoor: ctx.outdoor,
  });
  return {
    perMember: memberImpacts(ctx.base, after),
    doseSavedUg: ctx.base.totals.doseUg - after.totals.doseUg,
    co2SavedKg: ctx.base.totals.co2Kg - after.totals.co2Kg,
    blockDoseUg: blockDoseOf(ctx.base, candidate.change),
  };
};

const weightFor = (base: Ledger, memberId: string): number => {
  const member = base.members.find((m) => m.member.id === memberId);
  return member && isSensitive(member.member) ? SENSITIVE_WEIGHT : 1;
};

/** Ranking score: sensitivity-weighted share of each WHO-day saved, plus CO₂, times effort. */
export const scoreOf = (base: Ledger, swap: { impact: SwapImpact; effort: Effort }): number => {
  const health = swap.impact.perMember.reduce((sum, m) => {
    const whoDay = base.members.find((x) => x.member.id === m.memberId)?.dose.whoDayUg ?? 0;
    return whoDay > 0 ? sum + (weightFor(base, m.memberId) * m.doseSavedUg) / whoDay : sum;
  }, 0);
  return (health + CO2_WEIGHT * swap.impact.co2SavedKg) * EFFORT_FACTOR[swap.effort];
};

/** True when one footprint improves while the other worsens. */
export const isTradeOff = (impact: SwapImpact): boolean =>
  (impact.doseSavedUg < -DOSE_EPSILON_UG && impact.co2SavedKg > CO2_EPSILON_KG) ||
  (impact.doseSavedUg > DOSE_EPSILON_UG && impact.co2SavedKg < -CO2_EPSILON_KG);

/** Evaluates a candidate into a ranked swap. */
export const evaluate = (ctx: SwapContext, candidate: SwapCandidate): Swap => {
  const impact = impactOf(ctx, candidate);
  return {
    ...candidate,
    impact,
    score: scoreOf(ctx.base, { impact, effort: candidate.effort }),
    tradeOff: isTradeOff(impact),
  };
};
