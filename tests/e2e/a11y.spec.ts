import AxeBuilder from '@axe-core/playwright';
import { expect, loadSample, test } from './support';

const VIEWS = ['Ledger', 'Swaps', 'Home Air Lab', 'My day'] as const;

test('every screen has no axe violations (WCAG 2.2 AA)', async ({ page }) => {
  await page.goto('/');
  const start = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(start.violations).toEqual([]);
  await loadSample(page, /Sharma family/);
  for (const view of VIEWS) {
    await page.getByRole('button', { name: view, exact: true }).click();
    await page.waitForLoadState('networkidle');
    const result = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(result.violations, view).toEqual([]);
  }
});

test('keyboard only: skip link and a swap toggle', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to main content' })).toBeFocused();
  await loadSample(page, /Sharma family/);
  await page.getByRole('button', { name: 'Swaps' }).focus();
  await page.keyboard.press('Enter');
  const toggle = page.getByRole('switch').first();
  await toggle.focus();
  await page.keyboard.press('Space');
  await expect(toggle).toHaveAttribute('aria-checked', 'true');
});
