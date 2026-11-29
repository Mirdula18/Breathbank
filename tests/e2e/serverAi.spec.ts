import { expect, loadSample, test } from './support';

const HEADLINE = 'The site key explained these swaps for your household.';

test('server AI: explanations appear without opening Settings', async ({ page }) => {
  await page.route('**/api/gemini/status', (route) =>
    route.fulfill({ json: { enabled: true, model: 'gemini-3.5-flash-lite' } }),
  );
  await page.route('**/api/gemini/explain', (route) =>
    route.fulfill({ json: { result: { headline: HEADLINE, members: [], swaps: [] } } }),
  );
  await page.goto('/');
  await expect(page.getByLabel(/in your own words/)).toBeVisible();
  await expect(page.getByText(/Add your Gemini key in Settings/)).toBeHidden();
  await loadSample(page, /Sharma family/);
  await page.getByRole('button', { name: 'Swaps' }).click();
  await expect(page.getByText(HEADLINE)).toBeVisible();
  await expect(page.getByText(/Explanations by Gemini/)).toBeVisible();
  await expect(page.getByRole('dialog', { name: 'Settings' })).toBeHidden();
});
