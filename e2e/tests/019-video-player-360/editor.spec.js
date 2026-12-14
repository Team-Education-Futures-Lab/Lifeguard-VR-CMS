// Spec 019, US3: een video bekijken in de cursus-editor, zonder iets aan de cursus te veranderen (quickstart 6, 7).
import { expect, test } from '@playwright/test';
import { createTracker } from '../../helpers/org-api.js';
import { uniqueName } from '../../helpers/admin.js';
import { createCourse, draftSteps, openCourse, openStep, saveCourse } from '../../helpers/course.js';
import { collectFileRequests, expectPlaying, openPlayer, organisationWithVideos, player } from './helpers.js';

const t = createTracker();
test.afterEach(() => t.cleanup());

const block = (page) => page.locator('[data-test="block"]').filter({ has: page.locator('[data-test="play-video"]') }).first();

/** Niets veranderd: Opslaan en Ongedaan maken staan uit, het blok is niet geselecteerd. */
async function expectUnchanged(page) {
  await expect(page.locator('[data-test="save"]')).toBeDisabled();
  await expect(page.getByTitle('Ongedaan maken (Ctrl+Z)')).toBeDisabled();
}

async function closeWithEscape(page) {
  await page.keyboard.press('Escape');
  await expect(player(page)).toHaveCount(0);
}

test('afspelen vanaf het blok, het paneel, het venster en de lijst verandert niets aan de cursus (SC-006)', async ({ browser }) => {
  const name = uniqueName('Editor 360');
  const { api, page, videos } = await organisationWithVideos(t, browser, 'editor', [
    { file: 'valid-512x256.mp4', name, visibility: 'private' },
  ]);
  const videoId = videos.find((v) => v.name === name).id;
  const created = await createCourse(api, { name: uniqueName('019 cursus') });
  const course = await saveCourse(api, created, draftSteps(created).map((s) => (s.stepType === 'video' ? { ...s, videoId } : s)));
  const requests = collectFileRequests(page);

  // (a) "Canvas": de afspeelknop op het blok; het blok wordt niet geselecteerd of verplaatst.
  await openCourse(page, course.id, { view: 'Canvas' });
  const before = await block(page).boundingBox();
  await openPlayer(block(page));
  await expectPlaying(page);
  await page.keyboard.press('Delete');
  await page.keyboard.press('Control+z');
  await closeWithEscape(page);
  await expect(block(page)).not.toHaveClass(/selected/);
  expect(await block(page).boundingBox()).toEqual(before);
  await expect(page.locator('[data-test="block"]')).toHaveCount(3);
  await expectUnchanged(page);

  // (c) "Canvas": in het venster van het onderdeel; Escape sluit alleen de speler.
  const window = await openStep(page, name);
  await openPlayer(window.locator('.current'));
  await closeWithEscape(page);
  await expect(window).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expectUnchanged(page);

  // (b) "Canvas + paneel": na selecteren de afspeelknop in het paneel.
  await page.getByRole('radio', { name: 'Canvas + paneel', exact: true }).check();
  await page.locator('[data-test="block"]').filter({ hasText: name }).first().locator('.t').click();
  await openPlayer(page.locator('.current'));
  await closeWithEscape(page);
  await expect(page.locator('[data-test="save"]')).toBeDisabled();

  // (d) "Lijst": de afspeelknop op de rij.
  await page.getByRole('radio', { name: 'Lijst', exact: true }).check();
  await openPlayer(page.locator('.route > li').filter({ hasText: name }).first());
  await closeWithEscape(page);
  await expectUnchanged(page);

  // (f) in de editor gaan de verzoeken naar het adres van het onderdeel.
  expect(requests.length).toBeGreaterThan(0);
  expect(requests.every((r) => r.url.includes(`/courses/${course.id}/steps/`))).toBe(true);
});

test('een video die de eigenaar verwijderde, speelt in de editor nog af (FR-021)', async ({ browser }) => {
  const name = uniqueName('Verwijderd 360');
  const { api, page, videos } = await organisationWithVideos(t, browser, 'gone', [
    { file: 'valid-512x256.mp4', name, visibility: 'private' },
  ]);
  const videoId = videos.find((v) => v.name === name).id;
  const created = await createCourse(api, { name: uniqueName('019 cursus weg') });
  const course = await saveCourse(api, created, draftSteps(created).map((s) => (s.stepType === 'video' ? { ...s, videoId } : s)));
  expect((await api.delete(`/api/organisation/videos/${videoId}`)).status()).toBe(204);

  const requests = collectFileRequests(page);
  await openCourse(page, course.id, { view: 'Canvas' });
  await openPlayer(block(page));
  await expectPlaying(page);
  expect(requests.every((r) => r.url.includes('/steps/') && [200, 206].includes(r.status))).toBe(true);
  await closeWithEscape(page);

  // Weggaan vraagt niets: er is niets gewijzigd.
  await page.goto('/videos');
  await expect(page.locator('h1')).toHaveText('Videobibliotheek');
});
