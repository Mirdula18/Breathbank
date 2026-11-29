import type { ActivityKind, Mode } from '../household/types';
import type { SwapKind } from '../swaps/types';
import { clock, hoursText, num } from './format';
import { BAND_LABELS, KIND_LABELS, MODE_LABELS } from './labels';
import type { TextParams } from './params';
import type { SwapText } from './swapTextEn';

const kind = (p: TextParams): string => KIND_LABELS.hi[p.kind as ActivityKind];
const mode = (m: string | null): string => (m ? MODE_LABELS.hi[m as Mode] : '');
const t = (m: number | null): string => clock(m, 'hi');
const doseLine = (p: TextParams): string =>
  p.doseUg >= 0
    ? `PM2.5 की ${num(p.doseUg)} µg ख़ुराक कम होती है`
    : `PM2.5 की ${num(-p.doseUg)} µg ख़ुराक बढ़ती है`;
const co2Line = (p: TextParams): string =>
  p.co2Kg >= 0 ? `CO₂ ${String(p.co2Kg)} kg कम होता है` : `CO₂ ${String(-p.co2Kg)} kg बढ़ता है`;
const cleaner = (p: TextParams): string =>
  `${t(p.to)} की हवा ${t(p.from)} से साफ़ है (${num(p.toPm ?? 0)} बनाम ${num(p.fromPm ?? 0)} µg/m³ PM2.5)।`;

/** Hindi title and explanation for each swap kind. */
export const SWAP_TEXT_HI: Readonly<Record<SwapKind, (p: TextParams) => SwapText>> = {
  time_shift: (p) => ({
    title: `${p.name} का ${kind(p)} ${t(p.to)} पर करें`,
    why: `${cleaner(p)} ${doseLine(p)} — ${p.name} के दिन का ${num(p.pct)}%।`,
  }),
  departure_shift: (p) => ({
    title: `${p.name}: ${t(p.from)} की जगह ${t(p.to)} पर निकलें`,
    why: `${cleaner(p)} ${doseLine(p)}।`,
  }),
  mode_shift: (p) => ({
    title: `${p.name}: ${t(p.from)} का सफ़र ${mode(p.fromMode)} की जगह ${mode(p.mode)} से`,
    why: `इस सफ़र में ${doseLine(p)} और ${co2Line(p)}।`,
  }),
  carpool: (p) => ({
    title: `${p.name}: ${t(p.from)} की कार की सवारी साझा करें`,
    why: `एक और व्यक्ति के साथ जाने से आज ${co2Line(p)}।`,
  }),
  errand_batch: (p) => ({
    title: `${p.name}: सारे काम एक ही चक्कर में ${t(p.to)} पर`,
    why: `${num(p.count)} की जगह एक चक्कर से ${co2Line(p)}, और समय भी साफ़ हवा वाला है।`,
  }),
  move_indoors: (p) => ({
    title: `${p.name} का ${kind(p)} घर के अंदर करें`,
    why: `उस समय हवा ${p.band ? BAND_LABELS.hi[p.band] : 'ख़राब'} है। ${doseLine(p)} — ${p.name} के दिन का ${num(p.pct)}%।`,
  }),
  seal_windows: (p) => ({
    title: `${hoursText(p.hours, 'hi')} खिड़कियाँ बंद रखें`,
    why: `इन घंटों में बाहर PM2.5 सबसे ज़्यादा है। पूरे परिवार की ${doseLine(p)}।`,
  }),
  ventilate: (p) => ({
    title: `${hoursText(p.hours, 'hi')} घर में हवा आने दें`,
    why: `उस समय बाहर की हवा अंदर से साफ़ है। पूरे परिवार की ${doseLine(p)}।`,
  }),
  purifier: (p) => ({
    title: 'जब भी कोई घर पर हो, प्यूरीफ़ायर चलाएँ',
    why: `लोग जिस हवा में साँस लेते हैं उसे साफ़ करता है। पूरे परिवार की ${doseLine(p)}।`,
  }),
};
