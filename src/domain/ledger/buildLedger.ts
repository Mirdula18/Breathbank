import { memberDose, type BlockDose, type MemberDose } from '../dose/dose';
import type { Member, Scenario } from '../household/types';
import { simulateHome } from '../homeAir/massBalance';
import { blockCo2Kg } from '../impact/co2';

export interface MemberLedger {
  readonly member: Member;
  readonly dose: MemberDose;
  readonly co2Kg: number;
  /** The block that adds the most dose, or null when nothing was computed. */
  readonly biggest: BlockDose | null;
}

export interface Ledger {
  readonly members: readonly MemberLedger[];
  readonly homeIndoor: readonly (number | null)[];
  readonly totals: { readonly doseUg: number; readonly co2Kg: number };
}

const biggestBlock = (blocks: readonly BlockDose[]): BlockDose | null =>
  blocks.reduce<BlockDose | null>((best, b) => (b.doseUg > (best?.doseUg ?? 0) ? b : best), null);

/**
 * Per-member inhaled dose and CO₂ for one day from hourly outdoor PM2.5 (µg/m³, index = hour).
 * The single source of truth: swaps are evaluated by re-running this with the swap applied.
 */
export const buildLedger = (input: {
  scenario: Scenario;
  outdoor: readonly (number | null)[];
}): Ledger => {
  const { scenario, outdoor } = input;
  const homeIndoor = simulateHome({ outdoor, home: scenario.home });
  const members = scenario.household.members.map((member): MemberLedger => {
    const dose = memberDose(member, {
      outdoor,
      home: homeIndoor,
      buildingFiltered: member.buildingFiltered,
    });
    return {
      member,
      dose,
      co2Kg: member.blocks.reduce((sum, b) => sum + blockCo2Kg(b), 0),
      biggest: biggestBlock(dose.blocks),
    };
  });
  return {
    members,
    homeIndoor,
    totals: {
      doseUg: members.reduce((sum, m) => sum + m.dose.doseUg, 0),
      co2Kg: members.reduce((sum, m) => sum + m.co2Kg, 0),
    },
  };
};
