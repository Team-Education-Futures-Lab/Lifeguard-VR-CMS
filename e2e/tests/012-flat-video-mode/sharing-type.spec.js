import { test, expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { createTracker } from '../../helpers/org-api.js';
import { publishCourse } from '../../helpers/course.js';
import { libraryCard, openCourseLibrary, shareCourse } from '../../helpers/sharing.js';
import { addReference, takenOverRow, openTakenOver } from '../../helpers/references.js';
import { flatCourseSetup, questModes, setVideos } from './helpers.js';

// Spec 012, US4 en US6 (quickstart handmatig 6–7): het soort in de cursusbibliotheek (label en filter), bij een
// overgenomen cursus, op de Quest van de ontvanger, en de waarschuwing als een nieuwe versie van soort wisselt.

const t = createTracker();
test.afterEach(() => t.cleanup());

test('US4/US6: platte gedeelde cursus in de bibliotheek, overnemen, en een nieuwe versie van een ander soort', async ({ browser }) => {
  test.setTimeout(180_000);
  const owner = await flatCourseSetup(t, browser, '6');
  await publishCourse(owner.api, owner.course.id);
  await shareCourse(owner.api, owner.course.id, { visibility: 'public' });

  const b = await t.organisation({ name: uniqueName('E2E-012-6-B') });
  const page = await t.pageAs(browser, b.loginCode);
  await openCourseLibrary(page);
  await expect(libraryCard(page, owner.course.name).locator('[data-test="video-mode"]')).toHaveText('Plat');
  await page.locator('[data-test="video-mode-filter"]').selectOption('360');
  await expect(libraryCard(page, owner.course.name)).toHaveCount(0);
  await page.locator('[data-test="video-mode-filter"]').selectOption('flat');
  await expect(libraryCard(page, owner.course.name)).toBeVisible();

  // Overnemen: het overzicht toont "Plat", de Quest van B krijgt "flat".
  const apiB = await t.login(b.loginCode);
  await addReference(apiB, owner.course.id);
  expect((await questModes(t, b.questLinkCode)).get(owner.course.id)).toBe('flat');
  await openTakenOver(page);
  await expect(takenOverRow(page, owner.course.name).locator('[data-test="video-mode"]')).toHaveText('Plat');

  // De eigenaar maakt er een 360°-cursus van en publiceert: B krijgt de melding met de waarschuwing.
  await setVideos(owner.api, owner.course.id, owner.videos.round.id, owner.videos.round.id);
  // De nieuwe 360°-video is privé: delen vraagt de bevestiging van spec 009, die shareCourse geeft.
  await shareCourse(owner.api, owner.course.id, { visibility: 'public' });
  await openTakenOver(page);
  await takenOverRow(page, owner.course.name).locator('button.cc-main').click();
  await expect(page.locator('[data-test="video-mode-change"]')).toHaveText(
    "Let op: de nieuwe versie gebruikt 360°-video's in plaats van platte video's.",
  );
  // Tot B de nieuwe versie kiest, houdt de Quest de platte versie.
  expect((await questModes(t, b.questLinkCode)).get(owner.course.id)).toBe('flat');
  await page.locator('[data-test="use-new-version"]').click();
  await expect(page.locator('[data-test="video-mode-change"]')).toHaveCount(0);
  await expect.poll(async () => (await questModes(t, b.questLinkCode)).get(owner.course.id)).toBe('360');
});
