import type { Band } from '../aqi/constants';
import type { ActivityKind, Mode } from '../household/types';
import type { Verdict } from '../verdicts/outdoorVerdict';

export type Language = 'en' | 'hi';

type Labels<K extends string> = Readonly<Record<Language, Readonly<Record<K, string>>>>;

export const KIND_LABELS: Labels<ActivityKind> = {
  en: {
    sleep: 'sleep',
    home: 'time at home',
    office: 'office',
    school: 'school',
    ride: 'commute',
    chores: 'chores',
    errand: 'errand',
    walk: 'walk',
    brisk_walk: 'brisk walk',
    cycle: 'cycling',
    yoga_outdoor: 'outdoor yoga',
    sport: 'sport',
    run: 'run',
    play_light: 'outdoor play',
    play_active: 'active play',
  },
  hi: {
    sleep: 'नींद',
    home: 'घर पर समय',
    office: 'दफ़्तर',
    school: 'स्कूल',
    ride: 'आना-जाना',
    chores: 'घर का काम',
    errand: 'बाज़ार का काम',
    walk: 'सैर',
    brisk_walk: 'तेज़ सैर',
    cycle: 'साइकिल चलाना',
    yoga_outdoor: 'बाहर योग',
    sport: 'खेल',
    run: 'दौड़',
    play_light: 'बाहर खेलना',
    play_active: 'दौड़-भाग वाला खेल',
  },
};

export const MODE_LABELS: Labels<Mode> = {
  en: {
    walk: 'walk',
    cycle: 'bicycle',
    two_wheeler: 'two-wheeler',
    auto_cng: 'CNG auto',
    bus: 'bus',
    bus_ac: 'AC bus',
    car_petrol: 'petrol car',
    car_diesel: 'diesel car',
    car_ac_recirc: 'car (AC on recirculation)',
    metro: 'metro',
  },
  hi: {
    walk: 'पैदल',
    cycle: 'साइकिल',
    two_wheeler: 'दोपहिया',
    auto_cng: 'सीएनजी ऑटो',
    bus: 'बस',
    bus_ac: 'एसी बस',
    car_petrol: 'पेट्रोल कार',
    car_diesel: 'डीज़ल कार',
    car_ac_recirc: 'कार (एसी रीसर्कुलेशन पर)',
    metro: 'मेट्रो',
  },
};

export const BAND_LABELS: Labels<Band> = {
  en: {
    good: 'Good',
    satisfactory: 'Satisfactory',
    moderate: 'Moderate',
    poor: 'Poor',
    very_poor: 'Very Poor',
    severe: 'Severe',
  },
  hi: {
    good: 'अच्छा',
    satisfactory: 'संतोषजनक',
    moderate: 'मध्यम',
    poor: 'ख़राब',
    very_poor: 'बहुत ख़राब',
    severe: 'गंभीर',
  },
};

export const VERDICT_LABELS: Labels<Verdict> = {
  en: {
    go: 'Fine to go out',
    go_light: 'Go, but keep it light',
    limit: 'Avoid long or hard exertion',
    prefer_clean: 'Use a cleaner hour or go indoors',
    avoid: 'Avoid outdoor activity',
    stay_in: 'Stay indoors',
  },
  hi: {
    go: 'बाहर जाना ठीक है',
    go_light: 'जाएँ, पर हल्का रखें',
    limit: 'लंबी या भारी मेहनत से बचें',
    prefer_clean: 'साफ़ समय चुनें या अंदर रहें',
    avoid: 'बाहर की गतिविधि से बचें',
    stay_in: 'घर के अंदर रहें',
  },
};
