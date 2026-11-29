import { expect, loadSample, test } from './support';

test('parent: Sharma family ledger, swap on, ledger shrinks', async ({ page, problems }) => {
  await loadSample(page, /Sharma family/);
  await expect(page.getByText(/AQI \(CPCB method, estimated\)/)).toBeVisible();
  await expect(page.getByText(/Source: CAMS global forecast via Open-Meteo/)).toBeVisible();
  const total = page.getByText(/Household total/);
  const before = await total.textContent();
  await page.getByRole('button', { name: 'Swaps' }).click();
  const first = page.getByRole('switch').first();
  await first.click();
  await expect(first).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByRole('status').filter({ hasText: 'switched on' })).toBeAttached();
  await page.getByRole('button', { name: 'Ledger' }).click();
  await expect(page.getByText('Including the swaps you switched on')).toBeVisible();
  expect(await total.textContent()).not.toBe(before);
  expect(problems).toEqual([]);
});

test('senior: Home Air Lab shows purifier sizing', async ({ page }) => {
  await loadSample(page, /Verma/);
  await page.getByRole('button', { name: 'Home Air Lab' }).click();
  await expect(page.getByText(/meets the ⅔ rule/)).toBeVisible();
  await expect(page.getByText('Indoor and outdoor PM2.5 (µg/m³) by hour').first()).toBeVisible();
});

test('commuter: mode swaps show CO₂', async ({ page }) => {
  await loadSample(page, /Rohan/);
  await page.getByRole('button', { name: 'Swaps' }).click();
  await expect(page.getByText(/CO₂ (saved|added)/).first()).toBeVisible();
});

test('summary: before and after with export actions', async ({ page }) => {
  await loadSample(page, /Sharma family/);
  await page.getByRole('button', { name: 'My day' }).click();
  await expect(page.getByRole('heading', { name: /My day/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Copy summary' })).toBeVisible();
});

test('no key: describe-your-day asks for a key; settings dialog opens and closes', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByText(/Add your Gemini key in Settings/)).toBeVisible();
  await page.getByRole('button', { name: 'Settings' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Settings' });
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('location search finds Indian places', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('combobox').fill('Luck');
  await expect(page.getByRole('option', { name: /Lucknow/ })).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(
    page.getByRole('status').filter({ hasText: 'Selected place: Lucknow' }),
  ).toBeAttached();
  await expect(page.getByText(/Selected place: Lucknow, Uttar Pradesh/)).toBeVisible();
});
