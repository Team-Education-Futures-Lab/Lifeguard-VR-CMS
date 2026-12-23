import { test, expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { createTracker } from '../../helpers/org-api.js';
import { createCourse, openCourse, openCourseMenu } from '../../helpers/course.js';

// Spec 021, US4 (FR-030 t/m FR-033): de terugknop en de drie keuzes bij niet-opgeslagen wijzigingen.

const t = createTracker();
test.afterEach(() => t.cleanup());

test('US4: opslaan en terug, niet opslaan of annuleren', async ({ browser }) => {
  const org = await t.organisation({ name: uniqueName('E2E-021-US4') });
  const api = await t.login(org.loginCode);
  const course = await createCourse(api, { name: uniqueName('US4-021 cursus') });
  const page = await t.pageAs(browser, org.loginCode);
  const blocks = page.locator('[data-test="block"]');
  const question = page.getByRole('alertdialog', { name: 'Wijzigingen niet opgeslagen' });
  const back = page.locator('[data-test="back"]');
  const editorUrl = new RegExp(`/courses/${course.id}$`);
  const savedSteps = async () => (await (await api.get(`/api/organisation/courses/${course.id}`)).json()).steps.length;
  const addQuestion = async () => {
    await page.getByRole('button', { name: 'Vraagblok', exact: true }).click();
    await page.locator('aside.panel').getByRole('button', { name: 'Sluiten' }).click();
    await expect(blocks).toHaveCount(4);
  };

  // Zonder blokwijziging geen vraag; een net getypte titel gaat vanzelf mee.
  await page.goto('/course-library?tab=mine');
  await openCourse(page, course.id);
  await expect(back).toHaveText('Cursusbibliotheek');
  const title = uniqueName('US4-021 net getypt');
  await (await openCourseMenu(page)).getByRole('textbox', { name: 'Titel' }).fill(title);
  await back.click();
  await expect(page).toHaveURL(/\/course-library/);
  await expect(page.locator('li.row').filter({ hasText: title })).toBeVisible();

  // Annuleren en Escape: alles blijft staan.
  await openCourse(page, course.id);
  await addQuestion();
  await back.click();
  await expect(question.getByRole('button')).toHaveText(['Annuleren', 'Niet opslaan', 'Opslaan en terug']);
  await question.getByRole('button', { name: 'Annuleren' }).click();
  await expect(page).toHaveURL(editorUrl);
  await back.click();
  await expect(question).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(question).toHaveCount(0);
  await expect(page).toHaveURL(editorUrl);
  await expect(blocks).toHaveCount(4);

  // Niet opslaan, ook via het hoofdmenu; daar heet de eerste keuze "Opslaan en verlaten".
  await page.getByRole('navigation', { name: 'Hoofdmenu', exact: true }).getByRole('link', { name: 'Videobibliotheek' }).click();
  await expect(question.getByRole('button', { name: 'Opslaan en verlaten' })).toBeVisible();
  await question.getByRole('button', { name: 'Niet opslaan' }).click();
  await expect(page).toHaveURL(/\/videos/);
  expect(await savedSteps()).toBe(3);

  // De terugknop van de browser geeft dezelfde vraag; daarna opslaan en terug.
  await page.goto('/course-library?tab=mine');
  await page.locator('li.row').filter({ hasText: title }).locator('.cc-open').click();
  await expect(page).toHaveURL(editorUrl);
  await expect(blocks).toHaveCount(3);
  await addQuestion();
  await page.goBack();
  await expect(question).toBeVisible();
  await question.getByRole('button', { name: 'Opslaan en terug' }).click();
  // Bij de terugknop van de browser staat het adres er al vóór het antwoord: wacht op de bibliotheek zelf.
  await expect(page.locator('li.row').filter({ hasText: title })).toBeVisible();
  expect(await savedSteps()).toBe(4);
});
