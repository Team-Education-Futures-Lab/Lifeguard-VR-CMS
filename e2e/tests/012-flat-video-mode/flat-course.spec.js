import { test, expect } from '@playwright/test';
import { createTracker } from '../../helpers/org-api.js';
import { openCourse, openStep, publishCourse } from '../../helpers/course.js';
import { flatCourseSetup, questModes, withVideos } from './helpers.js';

// Spec 012, US2, US3 en US5 (quickstart handmatig 4–5, 8): een cursus met alleen platte video's. De videokeuze zet
// 360°-video's onderaan en uit; gemengd opslaan of publiceren lukt niet; een nieuwe versie mag van soort wisselen en
// de Quest krijgt het soort van de live versie.

const t = createTracker();
test.afterEach(() => t.cleanup());

test('US2: in een platte cursus staan 360°-video\'s onderaan, uitgeschakeld, met uitleg', async ({ browser }) => {
  test.setTimeout(120_000);
  const { api, page, course, videos } = await flatCourseSetup(t, browser, '2');
  // Alleen het eerste blok heeft een video: het tweede blok toont de videokeuze.
  const doc = await (await api.get(`/api/organisation/courses/${course.id}`)).json();
  const res = await api.put(`/api/organisation/courses/${course.id}`, {
    data: {
      draftVersionNumber: doc.draftVersionNumber, name: doc.name, description: doc.description,
      steps: withVideos(doc, videos.flatA.id, null),
    },
  });
  expect(res.status()).toBe(200);

  await openCourse(page, course.id);
  await expect(page.locator('[data-test="editor-video-mode"]')).toHaveText('Plat');
  const dialog = await openStep(page, 'Kies een video');
  await expect(dialog.locator('[data-test="video-option"]').filter({ hasText: videos.flatB.name })).toBeVisible();
  const off = dialog.locator('[data-test="video-option-off"]').filter({ hasText: videos.round.name });
  await expect(off).toBeVisible();
  await expect(off).toHaveAttribute('aria-disabled', 'true');
  await expect(off.locator('[data-test="video-mode"]')).toHaveText('360°');
  await expect(off).toHaveAttribute('title', "360°-video: deze cursus gebruikt platte video's.");
});

test('US2/US3/US5: gemengd wordt geweigerd; wisselen van soort in een nieuwe versie; de Quest krijgt het soort', async ({ browser }) => {
  test.setTimeout(120_000);
  const { org, api, course, videos } = await flatCourseSetup(t, browser, '3');

  // Publiceren met alleen platte video's lukt; de Quest krijgt "flat".
  await publishCourse(api, course.id);
  expect((await questModes(t, org.questLinkCode)).get(course.id)).toBe('flat');

  // Gemengd opslaan wordt geweigerd met de melding in gewone taal.
  const doc = await (await api.get(`/api/organisation/courses/${course.id}`)).json();
  const mixed = await api.put(`/api/organisation/courses/${course.id}`, {
    data: { draftVersionNumber: doc.draftVersionNumber, name: doc.name, description: doc.description, steps: withVideos(doc, videos.flatA.id, videos.round.id) },
  });
  expect(mixed.status()).toBe(400);
  expect((await mixed.json()).error.fields.steps).toBe("Gebruik in één cursus alleen 360°-video's of alleen platte video's.");

  // Beide video's vervangen door 360°: mag. Tot publiceren houdt de Quest "flat".
  const again = await (await api.get(`/api/organisation/courses/${course.id}`)).json();
  const switched = await api.put(`/api/organisation/courses/${course.id}`, {
    data: { draftVersionNumber: again.draftVersionNumber, name: again.name, description: again.description, steps: withVideos(again, videos.round.id, videos.round.id) },
  });
  expect(switched.status()).toBe(200);
  expect((await questModes(t, org.questLinkCode)).get(course.id)).toBe('flat');

  // Het cursusoverzicht toont het soort van het concept en dat er nog een platte versie op de Quest staat.
  const page = await t.pageAs(browser, org.loginCode);
  await page.goto('/courses');
  const row = page.locator('.row').filter({ hasText: course.name });
  await expect(row.locator('[data-test="video-mode"]')).toHaveText('360°');
  await expect(row.locator('[data-test="publication-detail"]')).toContainText('· Plat');

  const published = await publishCourse(api, course.id);
  expect(published.publication.versionNumber).toBe(2);
  expect((await questModes(t, org.questLinkCode)).get(course.id)).toBe('360');
});
