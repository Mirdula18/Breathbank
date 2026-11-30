import type { Block, Member } from '../household/types';
import { fillGaps } from '../routine/fillGaps';
import { inhalationRate } from './inhalationRates';
import { concentrationFor, type Environment } from './microenvironment';
import { hourShares } from './slots';

// Source: WHO Global Air Quality Guidelines (2021), 24-h PM2.5 guideline in µg/m³.
export const WHO_24H_PM25 = 15;

export interface BlockDose {
  readonly block: Block;
  readonly doseUg: number;
  readonly whoUg: number;
  readonly partial: boolean;
}

export interface MemberDose {
  readonly doseUg: number;
  readonly whoDayUg: number;
  readonly multiple: number;
  readonly partial: boolean;
  readonly blocks: readonly BlockDose[];
}

/** Inhaled PM2.5 (µg) for one block, and the dose at the WHO guideline for comparison. */
export const blockDose = (input: { block: Block; member: Member; env: Environment }): BlockDose => {
  const { block, member, env } = input;
  const rate = inhalationRate(member.ageBand, block.intensity);
  let doseUg = 0;
  let whoUg = 0;
  let partial = false;
  for (const { hour, minutes } of hourShares(block)) {
    const concentration = concentrationFor(block, env, hour);
    if (concentration === null) {
      partial = true;
      continue;
    }
    doseUg += concentration * rate * minutes;
    whoUg += WHO_24H_PM25 * rate * minutes;
  }
  return { block, doseUg, whoUg, partial };
};

/** Dose over the member's full day (gaps filled as home/sleep) and its WHO-day multiple. */
export const memberDose = (member: Member, env: Environment): MemberDose => {
  const blocks = fillGaps(member.blocks).map((block) => blockDose({ block, member, env }));
  const doseUg = blocks.reduce((sum, b) => sum + b.doseUg, 0);
  const whoDayUg = blocks.reduce((sum, b) => sum + b.whoUg, 0);
  return {
    doseUg,
    whoDayUg,
    multiple: whoDayUg > 0 ? doseUg / whoDayUg : 0,
    partial: blocks.some((b) => b.partial),
    blocks,
  };
};
