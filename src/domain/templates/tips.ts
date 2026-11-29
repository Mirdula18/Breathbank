import type { Band } from '../aqi/constants';
import { bandRank } from '../aqi/subIndex';
import type { Language } from './labels';

// Qualitative actions that are not counted in dose (PRD US-6 AC6). Sources: MODELS §8.
const TIP_IDS = [
  'n95',
  'no_mask_under_2',
  'exhaust_fan',
  'no_incense',
  'wet_clean',
  'plants',
] as const;
export type TipId = (typeof TIP_IDS)[number];

export interface TipConditions {
  readonly worstBand: Band | null;
  readonly hasUnderTwo: boolean;
}

const VERY_POOR = bandRank('very_poor');

/** Tips that apply today, in display order. */
export const tipsFor = (c: TipConditions): TipId[] => {
  const masks = c.worstBand !== null && bandRank(c.worstBand) >= VERY_POOR;
  return TIP_IDS.filter((id) => {
    if (id === 'n95') return masks;
    if (id === 'no_mask_under_2') return masks && c.hasUnderTwo;
    return true;
  });
};

export const TIP_TEXT: Readonly<Record<Language, Readonly<Record<TipId, string>>>> = {
  en: {
    n95: 'Outdoors in Very Poor or worse air, wear a well-fitted N95 or N99. Cloth and surgical masks do not stop fine particles.',
    no_mask_under_2:
      'Do not put masks on children under 2. Keep them indoors in clean air instead.',
    exhaust_fan: 'Run the kitchen exhaust or chimney every time you cook, especially when frying.',
    no_incense:
      'Skip incense, mosquito coils and candles on smoggy days — they add fine particles indoors.',
    wet_clean:
      'Wet-mop floors and wipe surfaces instead of dry sweeping, which stirs dust back into the air.',
    plants:
      'Houseplants are lovely, but they do not measurably clean PM2.5 from a room. Rely on sealing and filtration.',
  },
  hi: {
    n95: 'बहुत ख़राब या उससे बदतर हवा में बाहर जाएँ तो ठीक से फ़िट N95 या N99 मास्क पहनें। कपड़े और सर्जिकल मास्क बारीक कणों को नहीं रोकते।',
    no_mask_under_2: '2 साल से छोटे बच्चों को मास्क न पहनाएँ। उन्हें साफ़ हवा वाले कमरे में अंदर रखें।',
    exhaust_fan: 'खाना बनाते समय, ख़ासकर तलते समय, हर बार एग्ज़ॉस्ट या चिमनी चलाएँ।',
    no_incense: 'धुंध वाले दिनों में अगरबत्ती, मच्छर कॉइल और मोमबत्ती न जलाएँ — इनसे घर में बारीक कण बढ़ते हैं।',
    wet_clean: 'सूखी झाड़ू की जगह गीला पोछा लगाएँ, ताकि धूल फिर से हवा में न उड़े।',
    plants:
      'पौधे अच्छे हैं, पर वे कमरे से PM2.5 को मापने लायक़ साफ़ नहीं करते। खिड़कियाँ बंद रखना और फ़िल्टर करना ज़्यादा असरदार है।',
  },
};
