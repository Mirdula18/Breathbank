import { expect, test as base, type Page } from '@playwright/test';
import aq from '../fixtures/aq-delhi-winter.synthetic.json' with { type: 'json' };
import clean from '../fixtures/aq-guwahati-clean.synthetic.json' with { type: 'json' };
import geo from '../fixtures/geocode-lucknow.json' with { type: 'json' };
import weather from '../fixtures/weather-delhi.synthetic.json' with { type: 'json' };

/** Shifts fixture timestamps so "today" in the fixture is today in the browser. */
const retime = <T extends { hourly: { time: string[] } }>(body: T): T => {
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  const time = body.hourly.time.map((_, i) => {
    const d = new Date(start.getTime() + i * 3_600_000);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${String(d.getFullYear())}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:00`;
  });
  return { ...body, hourly: { ...body.hourly, time } };
};

/** Serves recorded/synthetic Open-Meteo responses; E2E never calls live APIs. */
export const mockApis = async (page: Page, options: { failAir?: boolean } = {}): Promise<void> => {
  await page.route('https://air-quality-api.open-meteo.com/**', (route) => {
    if (options.failAir) return route.fulfill({ status: 500, body: '{}' });
    const isClean =
      new URL(route.request().url()).searchParams.get('latitude')?.startsWith('26.1') === true;
    return route.fulfill({ json: retime(isClean ? clean : aq) });
  });
  await page.route('https://api.open-meteo.com/**', (route) =>
    route.fulfill({ json: retime(weather) }),
  );
  await page.route('https://geocoding-api.open-meteo.com/**', (route) =>
    route.fulfill({ json: geo }),
  );
};

/** Collects CSP violations and console errors for the page's lifetime. */
export const watchProblems = (page: Page): string[] => {
  const problems: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') problems.push(`console: ${msg.text()}`);
  });
  page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`));
  return problems;
};

export const test = base.extend<{ problems: string[] }>({
  problems: [
    async ({ page }, use) => {
      const problems = watchProblems(page);
      await page.addInitScript(() => {
        document.addEventListener('securitypolicyviolation', (e) => {
          console.error(`CSP violation: ${e.violatedDirective} ${e.blockedURI}`);
        });
      });
      const now = new Date();
      // Pin the clock to 07:00 today so "past activities" never depend on when tests run.
      await page.clock.setFixedTime(
        new Date(now.getFullYear(), now.getMonth(), now.getDate(), 7, 0),
      );
      await mockApis(page);
      await use(problems);
      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

/** Loads a sample household from the start screen. */
export const loadSample = async (page: Page, title: RegExp): Promise<void> => {
  await page.goto('/');
  await page.getByRole('button', { name: title }).click();
  await expect(page.getByRole('heading', { name: 'Who breathes in what' })).toBeVisible();
};
