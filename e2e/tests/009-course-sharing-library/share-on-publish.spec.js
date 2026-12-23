import { test, expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { createTracker } from '../../helpers/org-api.js';
import { createCompleteCourse, draftSteps, expectPublishState, openCourse, saveCourse } from '../../helpers/course.js';
import { libraryCard, pickAvailability } from '../../helpers/sharing.js';

// Spec 009, US1 en US3 (quickstart 2, 3, 4, 16): een gedeelde cursus publiceren, en de waarschuwing over
// video's die niet algemeen beschikbaar zijn. createCompleteCourse gebruikt twee video's "Alleen eigen
// organisatie", dus delen geeft altijd de waarschuwing.

const t = createTracker();
test.afterEach(() => t.cleanup());

test('US1 + US3: delen bij publiceren, met de waarschuwing', async ({ browser }) => {
  test.setTimeout(120_000);
  const { api, page, course, videoNames } = await createCompleteCourse(t, browser, '009-1');
  await openCourse(page, course.id);

  // De bevestiging zegt wie de cursus te zien krijgt; de keuze zelf staat op de beschikbaarheidsknop (spec 021).
  await page.locator('[data-test="publish"]').click();
  const confirm = page.getByRole('alertdialog', { name: 'Cursus publiceren?' });
  await expect(confirm.locator('[data-test="library-note"]')).toHaveText('Andere organisaties zien deze cursus niet.');
  await expect(confirm.getByRole('radio')).toHaveCount(0);
  await confirm.getByRole('button', { name: 'Annuleren' }).click();
  await pickAvailability(page, 'public');
  await expect(page.locator('[data-test="availability-button"]')).toHaveText('Publiek');

  // "Publiek": eerst de waarschuwing met beide video's. Annuleren: niet gepubliceerd.
  await page.locator('[data-test="publish"]').click();
  await expect(confirm.locator('[data-test="library-note"]')).toHaveText('Alle organisaties zien hem ook in de cursusbibliotheek.');
  await confirm.locator('[data-test="publish-confirm"]').click();
  const warning = page.getByRole('alertdialog', { name: "Video's die niet algemeen beschikbaar zijn" });
  await expect(warning.locator('[data-test="warning-video"]')).toHaveText(videoNames);
  await warning.locator('[data-test="warning-cancel"]').click();
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  await expectPublishState(page, 'off');
  expect((await (await api.get(`/api/organisation/courses/${course.id}`)).json()).status).toBe('draft');

  // Doorgaan: gepubliceerd en gedeeld.
  await page.locator('[data-test="publish"]').click();
  await confirm.locator('[data-test="publish-confirm"]').click();
  await warning.locator('[data-test="warning-continue"]').click();
  await expectPublishState(page, 'current');
  const doc = await (await api.get(`/api/organisation/courses/${course.id}`)).json();
  expect(doc.availability.visibility).toBe('public');

  // Een andere organisatie ziet de cursus in de cursusbibliotheek.
  const other = await t.organisation({ name: uniqueName('E2E-009-1-andere') });
  const otherPage = await t.pageAs(browser, other.loginCode);
  await otherPage.goto('/course-library?tab=discover');
  await expect(libraryCard(otherPage, course.name)).toBeVisible();

  // Een tekstwijziging bijwerken: geen venster en geen nieuwe waarschuwing (geen nieuwe beperkte video).
  const current = await (await api.get(`/api/organisation/courses/${course.id}`)).json();
  await saveCourse(api, current, draftSteps(current).map((s) => (s.stepType === 'question' ? { ...s, questionText: 'Wat doe je nu?' } : s)));
  await page.reload();
  await expectPublishState(page, 'outdated');
  await page.locator('[data-test="publish"]').click();
  await expectPublishState(page, 'current');
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
});
