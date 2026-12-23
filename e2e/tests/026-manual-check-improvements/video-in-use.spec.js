import { test, expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { createTracker } from '../../helpers/org-api.js';
import { createCourse, draftSteps, saveCourse } from '../../helpers/course.js';
import { expectAvailability, openLibraryAs, pickOnCard, uploadVideos } from '../../helpers/video-upload.js';

// Spec 026, US1: alleen een vraag bij het beperken van een video als een ander hem in een cursus gebruikt.

const t = createTracker();
test.afterEach(() => t.cleanup());

const QUESTION = '1 organisatie gebruikt deze video in een cursus en kan hem daarna niet meer zien.';

/** A heeft een publieke video, B gebruikt hem in een eigen cursus. */
async function usedVideo(browser, tag) {
  const orgA = await t.organisation({ name: uniqueName(`E2E-026-${tag}-A`) });
  const orgB = await t.organisation({ name: uniqueName(`E2E-026-${tag}-B`) });
  const name = uniqueName(`${tag}-026 video`);
  const page = await openLibraryAs(t, browser, orgA);
  await uploadVideos(page, [{ file: 'valid-512x256.mp4', name, visibility: 'public' }]);
  const apiB = await t.login(orgB.loginCode);
  const videosOfB = async () => (await (await apiB.get('/api/organisation/videos')).json()).videos;
  const video = (await videosOfB()).find((v) => v.name === name);
  const course = await createCourse(apiB, { name: uniqueName(`${tag}-026 cursus van B`) });
  let placed = false;
  await saveCourse(apiB, course, draftSteps(course).map((s) => {
    if (s.stepType !== 'video' || placed) return s;
    placed = true;
    return { ...s, videoId: video.id };
  }));
  return { page, name, orgB, course, seenByB: async () => (await videosOfB()).some((v) => v.id === video.id) };
}

/** Het antwoord van de server op de volgende wijziging van een video. */
const nextPatch = (page) => page.waitForResponse((r) => r.request().method() === 'PATCH' && /\/videos\/\d+$/.test(r.url()));

test('de eigenaar krijgt de vraag alleen als een ander de video gebruikt en kwijtraakt', async ({ browser }) => {
  test.setTimeout(120_000);
  const { page, name, orgB, course, seenByB } = await usedVideo(browser, 'EIG');
  const question = page.locator('[data-test="restrict-question"]');

  // Privé: de vraag, zonder namen in het antwoord van de server. Annuleren verandert niets.
  const answer = nextPatch(page);
  await pickOnCard(page, name, 'private');
  const body = await (await answer).text();
  await expect(question).toHaveText(QUESTION);
  expect(JSON.parse(body).error.organisationCount).toBe(1);
  expect(body).not.toContain(orgB.name);
  expect(body).not.toContain(course.name);
  await page.locator('[data-test="restrict-cancel"]').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expectAvailability(page, name, 'Publiek');
  expect(await seenByB()).toBe(true);

  // Selectief met B erbij: B houdt de video, dus geen vraag.
  await pickOnCard(page, name, 'selective');
  const list = page.getByRole('dialog', { name: 'Organisaties kiezen' });
  await list.getByLabel(orgB.name, { exact: true }).check();
  await list.locator('[data-test="availability-save"]').click();
  await expectAvailability(page, name, 'Selectief');
  await expect(page.getByRole('dialog')).toHaveCount(0);

  // Privé, met alleen het toetsenbord: de vraag bevestigen.
  const button = page.locator('[data-test="video"]').filter({ hasText: name }).locator('[data-test="availability-button"]');
  await button.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowUp'); // van Selectief naar Privé
  await page.keyboard.press('Enter');
  await expect(question).toHaveText(QUESTION);
  await expect(page.locator('[data-test="restrict-cancel"]')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('[data-test="restrict-confirm"]')).toBeFocused();
  await page.keyboard.press('Enter');
  await expectAvailability(page, name, 'Privé');
  expect(await seenByB()).toBe(false);
});

test('voor de beheerder geldt dezelfde regel', async ({ browser }) => {
  test.setTimeout(120_000);
  const { name, seenByB } = await usedVideo(browser, 'BEH');
  const context = await browser.newContext({ storageState: 'playwright/.auth/admin.json', ignoreHTTPSErrors: true });
  const page = await context.newPage();
  await page.goto('/admin/videos');
  await page.locator('[data-test="search"]').fill(name);

  // Annuleren verandert niets.
  const question = page.locator('[data-test="restrict-question"]');
  await pickOnCard(page, name, 'private');
  await expect(question).toHaveText(QUESTION);
  await page.locator('[data-test="restrict-cancel"]').click();
  await expectAvailability(page, name, 'Publiek');
  expect(await seenByB()).toBe(true);

  await pickOnCard(page, name, 'private');
  await page.locator('[data-test="restrict-confirm"]').click();
  await expectAvailability(page, name, 'Privé');
  expect(await seenByB()).toBe(false);
  await context.close();
});
