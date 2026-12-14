import { test, expect } from '@playwright/test';
import { createTracker } from '../../helpers/org-api.js';
import { createCourse, draftSteps, openCourse, publishCourse, saveCourse } from '../../helpers/course.js';
import { addReference, takenOverRow } from '../../helpers/references.js';
import { libraryCard, shareCourse } from '../../helpers/sharing.js';
import { card, openLibraryAs, uploadVideos } from '../../helpers/video-upload.js';

// Spec 018, US3 (FR-009 t/m FR-013, SC-003): "plat" en "360" vinden video's en cursussen van die soort, in de
// videobibliotheek, de drie tabbladen van de cursusbibliotheek en de videokeuze in de editor.

const t = createTracker();
test.afterEach(() => t.cleanup());

/** Een unieke naam zonder cijfers, zodat "360" of "plat" er nooit toevallig in staat. */
const letterName = (prefix, sep = ' ') => `${prefix}${sep}${String(Date.now()).replace(/\d/g, (d) => 'abcdefghij'[d])}`;

/** Een cursus met in elk videoblok deze video. */
async function courseWith(api, name, videoId) {
  const created = await createCourse(api, { name });
  return saveCourse(api, created, draftSteps(created).map((s) => (s.stepType === 'video' ? { ...s, videoId } : s)));
}

async function search(page, query) {
  await page.locator('[data-test="search"]').fill(query);
}

test('US3: zoeken op "plat" en "360" op alle plekken', async ({ browser }) => {
  test.setTimeout(240_000);
  const a = await t.organisation({ name: letterName('E-zoek-A', '-') });
  const apiA = await t.login(a.loginCode);
  const page = await openLibraryAs(t, browser, a);
  const flatVideo = letterName('Zoekvideo vlak');
  const roundVideo = letterName('Zoekvideo rond');
  await uploadVideos(page, [
    { file: 'not-360-640x360.mp4', name: flatVideo, visibility: 'private' },
    { file: 'valid-512x256.mp4', name: roundVideo, visibility: 'private' },
  ]);
  const { videos } = await (await apiA.get('/api/organisation/videos')).json();
  const id = (name) => videos.find((v) => v.name === name).id;
  expect(videos.find((v) => v.name === flatVideo).videoMode).toBe('flat');

  const flatCourse = await courseWith(apiA, letterName('Zoekcursus vlak'), id(flatVideo));
  const roundCourse = await courseWith(apiA, letterName('Zoekcursus rond'), id(roundVideo));
  for (const course of [flatCourse, roundCourse]) {
    await publishCourse(apiA, course.id);
    await shareCourse(apiA, course.id, { visibility: 'public' });
  }
  const empty = await createCourse(apiA, { name: letterName('Zoekcursus leeg') });

  // Videobibliotheek.
  await page.goto('/videos');
  await search(page, 'plat');
  await expect(card(page, flatVideo)).toBeVisible();
  await expect(card(page, roundVideo)).toHaveCount(0);
  await search(page, '360');
  await expect(card(page, roundVideo)).toBeVisible();
  await expect(card(page, flatVideo)).toHaveCount(0);

  // Mijn cursussen.
  const mine = (name) => page.locator('li.row').filter({ hasText: name });
  await page.goto('/course-library?tab=mine');
  await search(page, 'platte');
  await expect(mine(flatCourse.name)).toBeVisible();
  await expect(mine(roundCourse.name)).toHaveCount(0);
  await search(page, '360°');
  await expect(mine(roundCourse.name)).toBeVisible();
  await expect(mine(flatCourse.name)).toHaveCount(0);

  // Videokeuze in de editor (een cursus zonder video's: beide soorten te kiezen).
  await openCourse(page, empty.id, { view: 'Canvas + paneel' });
  await page.locator('[data-test="block"]').filter({ hasText: 'Geen video' }).first().click();
  const panel = page.locator('aside.panel');
  const option = (name) => panel.locator('[data-test="video-option"]').filter({ hasText: name });
  await panel.locator('[data-test="video-search"]').fill('plat');
  await expect(option(flatVideo)).toBeVisible();
  await expect(option(roundVideo)).toHaveCount(0);
  await panel.locator('[data-test="video-search"]').fill('360 graden');
  await expect(option(roundVideo)).toBeVisible();
  await expect(option(flatVideo)).toHaveCount(0);

  // Overgenomen en Ontdekken, als organisatie B.
  const b = await t.organisation({ name: letterName('E-zoek-B', '-') });
  const apiB = await t.login(b.loginCode);
  await addReference(apiB, roundCourse.id);
  const pageB = await t.pageAs(browser, b.loginCode);
  await pageB.goto('/course-library?tab=taken-over');
  await search(pageB, '360');
  await expect(takenOverRow(pageB, roundCourse.name)).toBeVisible();
  await search(pageB, 'plat');
  await expect(takenOverRow(pageB, roundCourse.name)).toHaveCount(0);

  await pageB.goto('/course-library?tab=discover');
  await search(pageB, 'plat');
  await expect(libraryCard(pageB, flatCourse.name)).toBeVisible();
  await expect(libraryCard(pageB, roundCourse.name)).toHaveCount(0);
  await search(pageB, '360');
  await expect(libraryCard(pageB, roundCourse.name)).toBeVisible();
  await expect(libraryCard(pageB, flatCourse.name)).toHaveCount(0);
});
