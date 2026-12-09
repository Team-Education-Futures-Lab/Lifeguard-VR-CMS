import { test, expect } from '@playwright/test';
import { createTracker } from '../../helpers/org-api.js';
import { takenOverRow } from '../../helpers/references.js';
import { threeKinds } from './helpers.js';

// Spec 015, US5 (quickstart 11): op een smal scherm staan de onderdelen onder elkaar.

const t = createTracker();
test.afterEach(() => t.cleanup());

test('US5: kaarten op 375 en 768 px breed', async ({ browser }) => {
  test.setTimeout(240_000);
  const { page, ownNames, sharedName } = await threeKinds(t, browser, 'smal', { withCopy: false });
  for (const [width, height] of [
    [375, 812],
    [768, 1024],
  ]) {
    await page.setViewportSize({ width, height });
    for (const [tab, card] of [
      ['mine', page.locator('li.row').filter({ hasText: ownNames[0] })],
      ['taken-over', takenOverRow(page, sharedName)],
    ]) {
      await page.goto(`/course-library?tab=${tab}`);
      const outer = await card.locator('.course-card').boundingBox();
      const ys = [];
      for (const part of ['.cc-thumb', '.cc-status', '.cc-description']) {
        const box = await card.locator(part).boundingBox();
        ys.push(box.y);
        expect(box.x).toBeGreaterThanOrEqual(outer.x - 1);
        expect(box.x + box.width).toBeLessThanOrEqual(outer.x + outer.width + 1);
      }
      expect(ys).toEqual([...ys].sort((a, b) => a - b));
    }
    // De verwijderknop is zichtbaar zonder hover.
    await page.goto('/course-library?tab=mine');
    await expect(page.locator('li.row').filter({ hasText: ownNames[0] }).getByTitle('Verwijderen')).toHaveCSS('opacity', '1');
  }
});
