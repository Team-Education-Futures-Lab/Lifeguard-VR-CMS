import { test, expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { createTracker } from '../../helpers/org-api.js';
import { createCompleteCourse, draftSteps, openCourseMenu, saveCourse } from '../../helpers/course.js';
import { libraryCard, openCourseLibrary, shareCourse } from '../../helpers/sharing.js';
import { addReference, copyTakenOverCourse, questVersions } from '../../helpers/references.js';

// Spec 011, US2 (quickstart 7): de kopie is een gewone eigen cursus, maar wordt nooit gedeeld.

const t = createTracker();
test.afterEach(() => t.cleanup());

test('US2: de kopie bijwerken, niet delen, van de bril halen en verwijderen', async ({ browser }) => {
  test.setTimeout(180_000);
  const shared = await createCompleteCourse(t, browser, '011-2');
  await shareCourse(shared.api, shared.course.id, { visibility: 'public' });
  const b = await t.organisation({ name: uniqueName('E2E-011-2-B') });
  const api = await t.login(b.loginCode);
  await addReference(api, shared.course.id);

  const page = await t.pageAs(browser, b.loginCode);
  const copyId = await copyTakenOverCourse(page, shared.course.name);

  // Een wijziging opslaan (via de API, de editor zelf is elders getest) en bijwerken in de editor.
  const doc = await (await api.get(`/api/organisation/courses/${copyId}`)).json();
  await saveCourse(api, doc, draftSteps(doc).map((s) => (s.stepType === 'question' ? { ...s, questionText: 'Aangepaste vraag?' } : s)));
  await page.reload();
  await page.locator('[data-test="publish"]').click();
  await expect(page.getByText('Bijgewerkt naar versie 2')).toBeVisible();
  expect((await questVersions(t, b.questLinkCode)).get(copyId)).toBe(2);

  // De beschikbaarheid is "Privé" en niet te wijzigen: niet in de topbar en niet in het titelmenu.
  const menu = await openCourseMenu(page);
  for (const button of [page.locator('.left > [data-test="availability-control"] button'), menu.locator('[data-test="availability-button"]')]) {
    await expect(button).toHaveText('Privé');
    await expect(button).toHaveAttribute('aria-disabled', 'true');
    await expect(button).toHaveAttribute('title', 'Een aangepaste cursus is alleen voor jouw organisatie en kan niet gedeeld worden.');
  }
  await page.keyboard.press('Escape');

  // In geen enkele bibliotheek.
  await openCourseLibrary(page);
  await expect(libraryCard(page, shared.course.name)).toHaveCount(1); // het origineel van A
  expect((await api.get(`/api/organisation/course-library/${copyId}`)).status()).toBe(404);
  expect((await shared.api.get(`/api/organisation/course-library/${copyId}`)).status()).toBe(404);

  // Van de bril halen en verwijderen zoals elke eigen cursus.
  expect((await api.post(`/api/organisation/courses/${copyId}/unpublish`)).status()).toBe(200);
  expect((await questVersions(t, b.questLinkCode)).has(copyId)).toBe(false);
  expect((await api.delete(`/api/organisation/courses/${copyId}`)).status()).toBe(204);
  expect((await shared.api.get(`/api/organisation/courses/${shared.course.id}`)).status()).toBe(200);
});
