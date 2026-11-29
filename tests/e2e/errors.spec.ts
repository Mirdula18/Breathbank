import { expect, test } from '@playwright/test';
import { mockApis } from './support';

test('shows a retryable error when live data fails, never invented numbers', async ({ page }) => {
  const now = new Date();
  await page.clock.setFixedTime(new Date(now.getFullYear(), now.getMonth(), now.getDate(), 7, 0));
  await mockApis(page, { failAir: true });
  await page.goto('/');
  await page.getByRole('button', { name: /Sharma family/ }).click();
  await expect(page.getByRole('alert')).toContainText('Live air-quality data could not be loaded.');
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
  await expect(page.getByText(/µg\/m³/)).toHaveCount(0);
});
