import type { Mock } from 'vitest';
import aq from '../fixtures/aq-delhi-winter.synthetic.json';
import clean from '../fixtures/aq-guwahati-clean.synthetic.json';
import geo from '../fixtures/geocode-lucknow.json';
import weather from '../fixtures/weather-delhi.synthetic.json';
import { jsonResponse, stubFetch } from './fetch';

const pad = (n: number): string => String(n).padStart(2, '0');

/** Shifts fixture timestamps so the fixture's middle day is today. */
export const retime = <T extends { hourly: { time: string[] } }>(body: T, now = new Date()): T => {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const time = body.hourly.time.map((_, i) => {
    const d = new Date(start.getTime() + i * 3_600_000);
    return `${String(d.getFullYear())}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:00`;
  });
  return { ...body, hourly: { ...body.hourly, time } };
};

interface StubOptions {
  readonly failAir?: boolean;
  readonly clean?: boolean;
  /** Serve the Pages Functions as if the site held a key; `explain` is the proxied result. */
  readonly serverAi?: { readonly explain: unknown };
}

const airResponse = (options: StubOptions): Response => {
  if (options.failAir) return jsonResponse({}, 404);
  return jsonResponse(retime(options.clean ? clean : aq));
};

/** Same-origin /api/gemini/* routes: 404 unless server AI is switched on for the test. */
const apiResponse = (url: string, options: StubOptions): Response => {
  if (!options.serverAi) return jsonResponse({}, 404);
  return url.endsWith('/status')
    ? jsonResponse({ enabled: true, model: 'gemini-3.5-flash-lite' })
    : jsonResponse({ result: options.serverAi.explain });
};

/** Stubs Open-Meteo endpoints with fixtures (tests only — runtime always calls the live API). */
export const stubOpenMeteo = (
  options: StubOptions = {},
): Mock<(input: RequestInfo | URL) => Promise<Response>> =>
  stubFetch((url) => {
    if (url.startsWith('/api/')) return apiResponse(url, options);
    const host = new URL(url).host;
    if (host.startsWith('air-quality')) return airResponse(options);
    if (host.startsWith('geocoding')) return jsonResponse(geo);
    return jsonResponse(retime(weather));
  });
