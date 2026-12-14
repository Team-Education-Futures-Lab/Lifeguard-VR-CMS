// Spec 019, US5: de beheerder bekijkt een video (quickstart 9).
import { expect, test } from '@playwright/test';
import { createTracker, ADMIN_STATE } from '../../helpers/org-api.js';
import { uniqueName } from '../../helpers/admin.js';
import { createCourse, draftSteps, saveCourse } from '../../helpers/course.js';
import { expectPlaying, openPlayer, organisationWithVideos, player } from './helpers.js';

const t = createTracker();
test.afterEach(() => t.cleanup());
test.use({ storageState: ADMIN_STATE });

test('de beheerder speelt video\'s af vanuit het overzicht en het venster, ook een verwijderde in een cursus', async ({ browser, page }) => {
  const active = uniqueName('Beheer actief');
  const removed = uniqueName('Beheer verwijderd');
  const { org, api, videos } = await organisationWithVideos(t, browser, 'adm', [
    { file: 'valid-512x256.mp4', name: active, visibility: 'private' },
    { file: 'valid-512x256.mp4', name: removed, visibility: 'private' },
  ]);
  const removedId = videos.find((v) => v.name === removed).id;
  const created = await createCourse(api, { name: uniqueName('019 beheer') });
  await saveCourse(api, created, draftSteps(created).map((s) => (s.stepType === 'video' ? { ...s, videoId: removedId } : s)));
  expect((await api.delete(`/api/organisation/videos/${removedId}`)).status()).toBe(204);

  {
    await page.goto('/admin/videos');
    const row = (name) => page.locator('[data-test="video"]').filter({ hasText: name });

    // Vanuit het overzicht: de inforegel toont de organisatie, zonder icoon.
    const dialog = await openPlayer(row(active));
    await expect(dialog.locator('[data-test="player-origin"]')).toHaveText(org.name);
    await expect(dialog.locator('[data-test="player-origin"] .origin-icon')).toHaveCount(0);
    await expectPlaying(page);
    await page.keyboard.press('Escape');
    await expect(player(page)).toHaveCount(0);

    // Vanuit het venster van de video.
    await row(active).locator('button.open').click();
    const window = page.getByRole('dialog', { name: active });
    await expect(window).toBeVisible();
    await openPlayer(window);
    await expectPlaying(page);
    await page.keyboard.press('Escape');
    await expect(player(page)).toHaveCount(0);
    await expect(window).toBeVisible();
    await page.keyboard.press('Escape');

    // Een zacht verwijderde video die nog in een cursus staat.
    await page.locator('[data-test="deleted-held"]').check();
    await openPlayer(row(removed));
    await expectPlaying(page);
    await page.keyboard.press('Escape');
  }
});
