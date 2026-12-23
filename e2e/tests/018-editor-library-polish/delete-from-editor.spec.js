import { test, expect } from '@playwright/test';
import { createTracker } from '../../helpers/org-api.js';
import { uniqueName } from '../../helpers/admin.js';
import { createCourse, createCompleteCourse, openCourse, openCourseMenu, publishCourse } from '../../helpers/course.js';
import { addReference, copyTakenOverCourse } from '../../helpers/references.js';
import { shareCourse } from '../../helpers/sharing.js';

// Spec 018, US4 (FR-014 t/m FR-019, SC-004, SC-005): een cursus verwijderen vanuit de editor (sinds spec 021 met
// "Cursus verwijderen" in het titelmenu), met dezelfde bevestiging als het prullenbakje in "Mijn cursussen", en dan terug naar "Mijn cursussen".

const t = createTracker();
test.afterEach(() => t.cleanup());

const row = (page, name) => page.locator('li.row').filter({ hasText: name });
const mineCount = (page) => page.locator('[data-test="tab-mine"] [data-test="tab-count"]');

/** Adds a question: an unsaved change. */
async function addQuestion(page) {
  await page.getByRole('button', { name: 'Vraagblok', exact: true }).click();
}

async function openDeleteFromEditor(page) {
  await (await openCourseMenu(page)).getByRole('button', { name: 'Cursus verwijderen' }).click();
  return page.getByRole('alertdialog').filter({ hasText: 'Hele cursus verwijderen?' });
}

test('US4: gepubliceerde, gedeelde en overgenomen cursus verwijderen uit de editor', async ({ browser }) => {
  test.setTimeout(180_000);
  const { org, api, course, page } = await createCompleteCourse(t, browser, '018-US4');
  await publishCourse(api, course.id);
  await shareCourse(api, course.id, { visibility: 'public' });
  const b = await t.organisation({ name: uniqueName('E2E-018-US4-B') });
  await addReference(await t.login(b.loginCode), course.id);
  expect(org).toBeTruthy();

  // De tekst van het prullenbakje in "Mijn cursussen".
  await page.goto('/course-library?tab=mine');
  await row(page, course.name).getByTitle('Verwijderen').click();
  const listConfirm = page.getByRole('alertdialog').filter({ hasText: 'Hele cursus verwijderen?' });
  const listText = await listConfirm.innerText();
  expect(listText).toContain('VR-brillen');
  expect(listText).toContain('cursusbibliotheek');
  expect(listText).toContain('1 organisatie heeft deze cursus overgenomen');
  await listConfirm.getByRole('button', { name: 'Annuleren' }).click();
  const before = Number(await mineCount(page).innerText());

  // Dezelfde tekst in de editor; "Annuleren" laat de editor staan.
  await openCourse(page, course.id);
  let confirm = await openDeleteFromEditor(page);
  expect(await confirm.innerText()).toBe(listText);
  await confirm.getByRole('button', { name: 'Annuleren' }).click();
  await expect(confirm).toBeHidden();
  await expect(page).toHaveURL(new RegExp(`/courses/${course.id}$`));

  // Verwijderen: terug naar "Mijn cursussen", met de melding en één cursus minder.
  confirm = await openDeleteFromEditor(page);
  await confirm.getByRole('button', { name: 'Cursus verwijderen' }).click();
  await expect(page).toHaveURL(/\/course-library\?tab=mine$/);
  await expect(page.getByText('Cursus verwijderd')).toBeVisible();
  await expect(row(page, course.name)).toHaveCount(0);
  await expect(mineCount(page)).toHaveText(String(before - 1));
});

test('US4: een eigen kopie verwijderen, ook met niet-opgeslagen wijzigingen', async ({ browser }) => {
  test.setTimeout(180_000);
  const owner = await createCompleteCourse(t, browser, '018-US4-kopie');
  await publishCourse(owner.api, owner.course.id);
  await shareCourse(owner.api, owner.course.id, { visibility: 'public' });
  const b = await t.organisation({ name: uniqueName('E2E-018-US4-K') });
  const apiB = await t.login(b.loginCode);
  await addReference(apiB, owner.course.id);
  const page = await t.pageAs(browser, b.loginCode);
  const copyId = await copyTakenOverCourse(page, owner.course.name);
  await expect((await openCourseMenu(page)).locator('[data-test="course-menu-origin"]')).toHaveText(/^Gebaseerd op /);
  await page.keyboard.press('Escape');

  // Een niet-opgeslagen wijziging: na bevestigen komt er geen tweede vraag.
  await addQuestion(page);
  await expect(page.locator('[data-test="save"]')).toHaveText('Opslaan');
  const confirm = await openDeleteFromEditor(page);
  await confirm.getByRole('button', { name: 'Cursus verwijderen' }).click();
  await expect(page).toHaveURL(/\/course-library\?tab=mine$/);
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  const res = await apiB.get(`/api/organisation/courses/${copyId}`);
  expect(res.status()).toBe(404);
});

test('US4: verwijderen kan niet bij een nieuwe, lege cursus tijdens opslaan', async ({ browser }) => {
  const org = await t.organisation({ name: uniqueName('E2E-018-US4-L') });
  const course = await createCourse(await t.login(org.loginCode), { name: uniqueName('US4-018 leeg') });
  const page = await t.pageAs(browser, org.loginCode);
  await openCourse(page, course.id);
  await page.route('**/api/organisation/courses/*', async (route) => {
    if (route.request().method() === 'PUT') await new Promise((r) => setTimeout(r, 1500));
    await route.continue();
  });
  await addQuestion(page);
  await page.locator('[data-test="save"]').click();
  await expect((await openCourseMenu(page)).locator('[data-test="delete-course"]')).toBeDisabled();
});
