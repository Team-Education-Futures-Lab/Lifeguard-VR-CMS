import { test, expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { createTracker } from '../../helpers/org-api.js';
import { createCompleteCourse, expectPublishState, openCourse, openUnpublish } from '../../helpers/course.js';
import { libraryCard, shareCourse } from '../../helpers/sharing.js';

// Spec 009, US5 (quickstart 12, 13): een gedeelde cursus verdwijnt uit de cursusbibliotheek als hij van de bril
// gehaald of verwijderd wordt.

const t = createTracker();
test.afterEach(() => t.cleanup());

test('US5: van de bril halen, opnieuw publiceren en verwijderen', async ({ browser }) => {
  test.setTimeout(150_000);
  const { api, page, course } = await createCompleteCourse(t, browser, '009-5');
  await shareCourse(api, course.id, { visibility: 'public' });
  const b = await t.organisation({ name: uniqueName('E2E-009-5-B') });
  const pageB = await t.pageAs(browser, b.loginCode);
  await pageB.goto('/course-library?tab=discover');
  await expect(libraryCard(pageB, course.name)).toBeVisible();

  // Van de bril halen: de bevestiging noemt de cursusbibliotheek; B ziet de cursus na herladen niet meer.
  await openCourse(page, course.id);
  const unpublish = await openUnpublish(page);
  await expect(unpublish.locator('[data-test="unpublish-library-note"]')).toHaveText(
    'Andere organisaties zien hem dan ook niet meer in de cursusbibliotheek.',
  );
  await unpublish.getByRole('button', { name: 'Van bril halen' }).click();
  await expectPublishState(page, 'off');
  await pageB.reload();
  await expect(pageB.getByRole('heading', { name: 'Cursusbibliotheek' })).toBeVisible();
  await expect(libraryCard(pageB, course.name)).toHaveCount(0);

  // Opnieuw publiceren: de cursus is nog "Publiek"; delen geeft opnieuw de waarschuwing.
  await page.locator('[data-test="publish"]').click();
  const confirm = page.getByRole('alertdialog', { name: 'Cursus publiceren?' });
  await expect(confirm.locator('[data-test="library-note"]')).toHaveText('Alle organisaties zien hem ook in de cursusbibliotheek.');
  await confirm.locator('[data-test="publish-confirm"]').click();
  await page.locator('[data-test="warning-continue"]').click();
  await expectPublishState(page, 'current');
  await pageB.reload();
  await expect(libraryCard(pageB, course.name)).toBeVisible();

  // Verwijderen terwijl B de bibliotheek open heeft: B krijgt bij openen een melding en de cursus gaat uit de lijst.
  expect((await api.delete(`/api/organisation/courses/${course.id}`)).status()).toBe(204);
  await libraryCard(pageB, course.name).locator('button.cc-main').click();
  await expect(pageB.getByText('Deze cursus is niet meer beschikbaar.')).toBeVisible();
  await expect(libraryCard(pageB, course.name)).toHaveCount(0);
});
