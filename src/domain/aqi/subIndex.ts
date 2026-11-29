import { at } from '../shared/arrays';
import { AQI_CAP, AQI_UPPER, BANDS, CONC_UPPER, type Band, type Pollutant } from './constants';

const lowerBound = (bounds: readonly number[], band: number): number =>
  band === 0 ? 0 : at(bounds, band - 1);

/**
 * CPCB sub-index for one pollutant by linear interpolation within its band.
 * Concentration in µg/m³ (CO in mg/m³). Values above the top breakpoint return 500.
 */
export const subIndex = (pollutant: Pollutant, concentration: number): number => {
  const uppers = CONC_UPPER[pollutant];
  const band = uppers.findIndex((upper) => concentration <= upper);
  if (band === -1) return AQI_CAP;
  const concLow = lowerBound(uppers, band);
  const aqiLow = lowerBound(AQI_UPPER, band);
  const fraction = (Math.max(concentration, 0) - concLow) / (at(uppers, band) - concLow);
  return Math.round(aqiLow + fraction * (at(AQI_UPPER, band) - aqiLow));
};

/** CPCB band for an AQI value (values above 500 are 'severe'). */
export const bandForAqi = (aqi: number): Band => {
  const index = AQI_UPPER.findIndex((upper) => aqi <= upper);
  return at(BANDS, index === -1 ? BANDS.length - 1 : index);
};

/** Position of a band in severity order (good = 0). */
export const bandRank = (band: Band): number => BANDS.indexOf(band);
