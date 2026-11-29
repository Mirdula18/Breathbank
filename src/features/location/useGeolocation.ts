import { useState } from 'react';
import { en } from '@/i18n/en';
import type { SelectedPlace } from '@/stores/location';
import { QUICK_PICKS } from '../household/samples';
import { inIndia, nearest } from './geo';

type GeoStatus = 'idle' | 'locating' | 'error';

export interface Geolocation {
  readonly status: GeoStatus;
  readonly message: string | null;
  readonly locate: () => void;
}

/** Asks for the device location only when the user presses the button. */
export const useGeolocation = (onFound: (place: SelectedPlace) => void): Geolocation => {
  const [status, setStatus] = useState<GeoStatus>('idle');
  const [message, setMessage] = useState<string | null>(null);

  const fail = (text: string): void => {
    setStatus('error');
    setMessage(text);
  };

  const locate = (): void => {
    if (!('geolocation' in navigator)) {
      fail(en.location.unavailable);
      return;
    }
    setStatus('locating');
    setMessage(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (!inIndia(coords.latitude, coords.longitude)) {
          fail(en.location.outside);
          return;
        }
        setStatus('idle');
        const near = nearest(coords.latitude, coords.longitude, QUICK_PICKS);
        onFound({
          name: en.location.current,
          region: near ? `near ${near.name}` : '',
          latitude: coords.latitude,
          longitude: coords.longitude,
        });
      },
      (error) => {
        fail(error.code === error.PERMISSION_DENIED ? en.location.denied : en.location.unavailable);
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 600_000 },
    );
  };

  return { status, message, locate };
};
