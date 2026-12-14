import { test, expect } from '@playwright/test';
import { createTracker } from '../../helpers/org-api.js';
import { openCourse } from '../../helpers/course.js';
import { courseWithLongNames, expectInViewport, expectNoHorizontalOverflow, WIDTHS } from './helpers.js';

// Spec 018, US1 (FR-001 t/m FR-003, SC-001): een videonaam van 200 tekens blijft binnen zijn vak, in elke
// weergave van de editor en in de videokeuze, bij 1024, 1280, 1440 en 1920 px.

const t = createTracker();
test.afterEach(() => t.cleanup());

const block = (page, name) => page.locator('[data-test="block"]').filter({ hasText: name.slice(0, 24) });

test('US1: een lange videonaam duwt de editor niet naar rechts', async ({ browser }) => {
  test.setTimeout(300_000);
  const { page, course, names } = await courseWithLongNames(t, browser, 'long');

  for (const width of WIDTHS) {
    await test.step(`${width} px`, async () => {
      await page.setViewportSize({ width, height: 900 });

      // Canvas + paneel: het paneel en de videokeuze.
      await openCourse(page, course.id, { view: 'Canvas + paneel' });
      for (const name of names) {
        const node = block(page, name);
        await expect(node).toBeVisible();
        await expect.soft(node.locator(`[title="${name}"]`)).toHaveCount(1);
        await expectNoHorizontalOverflow(page, '[data-test="block"]');
        await node.click();
        const panel = page.locator('aside.panel');
        await expect(panel).toBeVisible();
        await expectNoHorizontalOverflow(page, '.side');
        await expectInViewport(page, panel.getByRole('button', { name: 'Sluiten' }));
        await expect.soft(panel.locator(`[title="${name}"]`).first()).toBeVisible();

        await panel.getByRole('button', { name: 'Wijzig' }).click();
        await expect(panel.locator('[data-test="video-option"]').first()).toBeVisible();
        await expectNoHorizontalOverflow(page, '.side');
        await expectNoHorizontalOverflow(page, '.vp .options');
        await expectInViewport(page, panel.getByRole('button', { name: 'Sluiten' }));
        await panel.getByRole('button', { name: 'Annuleren' }).click();
        await panel.getByRole('button', { name: 'Sluiten' }).click();
      }

      // Canvas: het venster van een onderdeel.
      await page.getByRole('radio', { name: 'Canvas', exact: true }).check();
      for (const name of names) {
        await block(page, name).click();
        const dialog = page.getByRole('dialog');
        await expect(dialog).toBeVisible();
        await expectNoHorizontalOverflow(page, '.modal');
        await expectNoHorizontalOverflow(page, '.modal-body');
        await expectInViewport(page, dialog.getByRole('button', { name: 'Klaar' }));
        await dialog.getByRole('button', { name: 'Klaar' }).click();
      }

      // Lijst.
      await page.getByRole('radio', { name: 'Lijst', exact: true }).check();
      await expect(page.locator('.overview')).toBeVisible();
      await expectNoHorizontalOverflow(page, '.overview');
      for (const name of names) await expect.soft(page.locator(`.overview [title="${name}"]`).first()).toBeAttached();
    });
  }
});
