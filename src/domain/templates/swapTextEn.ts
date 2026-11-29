import type { SwapKind } from '../swaps/types';
import { clock, hoursText, num } from './format';
import { BAND_LABELS, KIND_LABELS, MODE_LABELS } from './labels';
import type { TextParams } from './params';
import type { ActivityKind, Mode } from '../household/types';

export interface SwapText {
  readonly title: string;
  readonly why: string;
}

const kind = (p: TextParams): string => KIND_LABELS.en[p.kind as ActivityKind];
const mode = (m: string | null): string => (m ? MODE_LABELS.en[m as Mode] : '');
const t = (m: number | null): string => clock(m, 'en');
const doseLine = (p: TextParams): string =>
  p.doseUg >= 0 ? `Saves ${num(p.doseUg)} µg of PM2.5` : `Adds ${num(-p.doseUg)} µg of PM2.5`;
const co2Line = (p: TextParams): string =>
  p.co2Kg >= 0 ? `cuts CO₂ by ${String(p.co2Kg)} kg` : `adds ${String(-p.co2Kg)} kg of CO₂`;
const cleaner = (p: TextParams): string =>
  `Air at ${t(p.to)} is cleaner than at ${t(p.from)} (${num(p.toPm ?? 0)} vs ${num(p.fromPm ?? 0)} µg/m³ PM2.5).`;

/** English title and explanation for each swap kind. */
export const SWAP_TEXT_EN: Readonly<Record<SwapKind, (p: TextParams) => SwapText>> = {
  time_shift: (p) => ({
    title: `Move ${p.name}'s ${kind(p)} to ${t(p.to)}`,
    why: `${cleaner(p)} ${doseLine(p)} — ${num(p.pct)}% of ${p.name}'s day.`,
  }),
  departure_shift: (p) => ({
    title: `${p.name}: leave at ${t(p.to)} instead of ${t(p.from)}`,
    why: `${cleaner(p)} ${doseLine(p)}.`,
  }),
  mode_shift: (p) => ({
    title: `${p.name}: ${t(p.from)} trip by ${mode(p.mode)} instead of ${mode(p.fromMode)}`,
    why: `${doseLine(p)} and ${co2Line(p)} on this trip.`,
  }),
  carpool: (p) => ({
    title: `${p.name}: share the ${t(p.from)} car ride`,
    why: `Splitting the trip with one other person ${co2Line(p)} today.`,
  }),
  errand_batch: (p) => ({
    title: `${p.name}: do the errands in one trip at ${t(p.to)}`,
    why: `One trip instead of ${num(p.count)} ${co2Line(p)}, in a cleaner part of the day.`,
  }),
  move_indoors: (p) => ({
    title: `Move ${p.name}'s ${kind(p)} indoors`,
    why: `Air during it is ${p.band ? BAND_LABELS.en[p.band] : 'poor'}. ${doseLine(p)} — ${num(p.pct)}% of ${p.name}'s day.`,
  }),
  seal_windows: (p) => ({
    title: `Keep windows shut ${hoursText(p.hours, 'en')}`,
    why: `Outdoor PM2.5 is highest in these hours. ${doseLine(p)} across the household.`,
  }),
  ventilate: (p) => ({
    title: `Air the home ${hoursText(p.hours, 'en')}`,
    why: `Outdoor air is cleaner than indoor air then. ${doseLine(p)} across the household.`,
  }),
  purifier: (p) => ({
    title: 'Run the purifier whenever someone is home',
    why: `Filters the air while people breathe it. ${doseLine(p)} across the household.`,
  }),
};
