import { expect, loadSample, test } from './support';

test.use({ viewport: { width: 320, height: 720 } });

test('reflows at 320 CSS px without horizontal scrolling', async ({ page }) => {
  await loadSample(page, /Sharma family/);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
