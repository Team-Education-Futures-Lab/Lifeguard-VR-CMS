// Spec 019, US4: een video bekijken voordat je hem kiest, ook een uitgeschakelde (quickstart 8).
import { expect, test } from '@playwright/test';
import { createTracker } from '../../helpers/org-api.js';
import { uniqueName } from '../../helpers/admin.js';
import { createCourse, draftSteps, openCourse, saveCourse } from '../../helpers/course.js';
import { expectPlaying, organisationWithVideos, player } from './helpers.js';

const t = createTracker();
test.afterEach(() => t.cleanup());

test('afspelen in de videokeuze kiest niets en laat de keuze open met dezelfde zoekterm', async ({ browser }) => {
  const tag = uniqueName('Keuze');
  const vr = `${tag} rond`;
  const flat = `${tag} plat`;
  const { api, page, videos } = await organisationWithVideos(t, browser, 'pick', [
    { file: 'valid-512x256.mp4', name: vr, visibility: 'private' },
    { file: 'not-360-640x360.mp4', name: flat, visibility: 'private' },
  ]);
  const vrId = videos.find((v) => v.name === vr).id;
  const created = await createCourse(api, { name: uniqueName('019 keuze') });
  // Eén blok met de 360°-video: de cursus is 360°, dus de platte video is uitgeschakeld.
  let first = true;
  const course = await saveCourse(api, created, draftSteps(created).map((s) => {
    if (s.stepType !== 'video') return s;
    const videoId = first ? vrId : null;
    first = false;
    return { ...s, videoId };
  }));

  await openCourse(page, course.id, { view: 'Canvas + paneel' });
  await page.locator('[data-test="block"]').filter({ hasText: 'Geen video' }).first().locator('.t').click();
  const search = page.locator('[data-test="video-search"]');
  await search.fill(tag);
  const options = page.locator('.options');
  await options.evaluate((list) => {
    list.scrollTop = list.scrollHeight;
  });
  const scrollTop = await options.evaluate((list) => list.scrollTop);

  for (const name of [vr, flat]) {
    const item = options.locator('li').filter({ hasText: name });
    await item.locator('[data-test="play-video"]').click();
    await expect(player(page)).toBeVisible();
    await expect(player(page).locator('[data-test="player-name"]')).toHaveText(name);
    await expectPlaying(page);
    await page.keyboard.press('Escape');
    await expect(player(page)).toHaveCount(0);
    await expect(item.locator('[data-test="play-video"]')).toBeFocused();
  }

  await expect(search).toHaveValue(tag);
  expect(await options.evaluate((list) => list.scrollTop)).toBe(scrollTop);
  await expect(page.locator('[data-test="save"]')).toBeDisabled();
  await expect(options.locator('[data-test="video-option-off"]').filter({ hasText: flat })).toBeVisible();

  // Kiezen werkt daarna nog gewoon.
  await options.locator('[data-test="video-option"]').filter({ hasText: vr }).click();
  await expect(page.locator('[data-test="save"]')).toBeEnabled();
});
