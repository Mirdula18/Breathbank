import type { Place } from '@/domain/household/types';

// Each place has a colour AND a pattern so segments differ without colour (WCAG 1.4.1).
export const PLACE_FILL: Readonly<Record<Place, string>> = {
  home: 'fill-place-home',
  indoor_other: 'fill-place-indoor',
  outdoor: 'fill-place-outdoor',
  transit: 'fill-place-transit',
};

export const PLACE_SWATCH: Readonly<Record<Place, string>> = {
  home: 'bg-place-home',
  indoor_other: 'bg-place-indoor',
  outdoor: 'bg-place-outdoor',
  transit: 'bg-place-transit',
};

export const PATTERN_PATH: Readonly<Record<Place, string>> = {
  home: '',
  indoor_other: 'M0 4 L4 0',
  outdoor: 'M2 0 L2 4',
  transit: 'M0 2 L4 2',
};
