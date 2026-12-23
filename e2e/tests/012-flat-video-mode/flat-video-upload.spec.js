import { test, expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { createTracker } from '../../helpers/org-api.js';
import { card, fillStep, ownCards, videoFixture } from '../../helpers/video-upload.js';

// Spec 012, US1 (quickstart handmatig 1–3) en het filter van US4: een platte video uploaden. Het uploadvenster
// toont vóór het uploaden het soort video; de bibliotheek toont "360°" of "Plat" en filtert erop.

const t = createTracker();
test.afterEach(() => t.cleanup());

test('US1: een platte en een 360°-video uploaden; het soort staat in venster en bibliotheek', async ({ browser }) => {
  const org = await t.organisation({ name: uniqueName('E2E-012-1') });
  const page = await t.pageAs(browser, org.loginCode);
  const dialog = page.getByRole('dialog');
  await page.goto('/videos');

  await page.locator('[data-test="file-input"]').setInputFiles([
    videoFixture('not-360-640x360.mp4'),
    videoFixture('portrait-360x640.mp4'),
    videoFixture('valid-512x256.mp4'),
  ]);
  // Het soort staat bij de stap van elke video (spec 023).
  const names = [uniqueName('012-1 liggend'), uniqueName('012-1 staand'), uniqueName('012-1 rond')];
  for (const [i, kind] of ['Platte video', 'Platte video', '360°-video'].entries()) {
    await expect(dialog.locator('[data-test="step"]')).toHaveText(`${i + 1} van 3`);
    await expect(dialog.locator('[data-test="video-mode-info"]')).toContainText(kind);
    await expect(dialog.getByRole('alert')).toHaveCount(0);
    await fillStep(page, { name: names[i] });
    await dialog.getByRole('button', { name: 'Uploaden' }).click();
  }
  for (const name of names) await expect(card(page, name)).toBeVisible({ timeout: 30_000 });

  await expect(card(page, names[0]).locator('[data-test="video-mode"]')).toHaveText('Plat');
  await expect(card(page, names[1]).locator('[data-test="video-mode"]')).toHaveText('Plat');
  await expect(card(page, names[2]).locator('[data-test="video-mode"]')).toHaveText('360°');

  // Filter op soort (US4).
  await page.locator('[data-test="video-mode-filter"]').selectOption('flat');
  await expect(ownCards(page)).toHaveCount(2);
  await page.locator('[data-test="video-mode-filter"]').selectOption('360');
  await expect(ownCards(page)).toHaveCount(1);
  await expect(card(page, names[2])).toBeVisible();
});

test('US1: een platte video die te groot is, wordt geweigerd met beide standen in de melding', async ({ browser }) => {
  const org = await t.organisation({ name: uniqueName('E2E-012-1b') });
  const page = await t.pageAs(browser, org.loginCode);
  const dialog = page.getByRole('dialog');
  await page.goto('/videos');

  await page.locator('[data-test="file-input"]').setInputFiles([videoFixture('flat-too-large-3000x3000.mp4')]);
  await expect(dialog.getByRole('alert')).toContainText('als de video rechtop is');
  await expect(dialog.getByRole('button', { name: 'Uploaden' })).toBeDisabled();
});
