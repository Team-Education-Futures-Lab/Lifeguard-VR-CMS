import { test, expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { createTracker } from '../../helpers/org-api.js';
import { createCourse, openCourse, openCourseMenu } from '../../helpers/course.js';

// Spec 021, US2 (FR-013 t/m FR-016, FR-023 t/m FR-029a): titel en beschrijving in het titelmenu, vanzelf opgeslagen.

const t = createTracker();
test.afterEach(() => t.cleanup());

async function setup(browser, tag) {
  const org = await t.organisation({ name: uniqueName(`E2E-021-${tag}`) });
  const api = await t.login(org.loginCode);
  const course = await createCourse(api, { name: uniqueName(`${tag}-021 cursus`) });
  const page = await t.pageAs(browser, org.loginCode);
  await openCourse(page, course.id);
  return { api, course, page };
}

test('US2: titel en beschrijving worden vanzelf opgeslagen, een blok niet', async ({ browser }) => {
  const { page } = await setup(browser, 'US2');
  const blocks = page.locator('[data-test="block"]');
  const save = page.locator('[data-test="save"]');
  const name = uniqueName('US2-021 nieuwe titel');

  // Een niet-opgeslagen blok, en daarna titel en beschrijving.
  await page.getByRole('button', { name: 'Vraagblok', exact: true }).click();
  await expect(blocks).toHaveCount(4);
  let menu = await openCourseMenu(page);
  const title = menu.getByRole('textbox', { name: 'Titel' });
  const description = menu.getByRole('textbox', { name: 'Beschrijving' });
  await expect(title).toBeFocused();
  await title.fill(name);
  await expect(page.locator('[data-test="course-menu"]')).toContainText(name);
  await expect(menu.locator('[data-test="details-state"]')).toHaveText('Opgeslagen');

  // Een leeg veld wordt niet opgeslagen; de voorbeeldtekst helpt.
  await description.fill('');
  await expect(description).toHaveAttribute('placeholder', 'Voor wie is deze cursus, welk niveau en hoe lang duurt hij?');
  await expect(menu.locator('[data-test="settings-error"]')).toHaveText('Vul een beschrijving in.');
  await description.fill('Voor beginners, 10 minuten');

  // Meteen sluiten slaat ook op; de melding staat dan onder "Opslaan".
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);
  await expect(page.locator('[data-test="course-menu"]')).toBeFocused();
  await expect(page.locator('[data-test="saved-flash"]')).toHaveText('Opgeslagen');
  await expect(save).toHaveText('Opslaan'); // het blok wacht nog

  // Herladen: titel en beschrijving zijn er nog, het blok niet.
  page.once('dialog', (dialog) => dialog.accept());
  await page.reload();
  await expect(blocks).toHaveCount(3);
  menu = await openCourseMenu(page);
  await expect(title).toHaveValue(name);
  await expect(description).toHaveValue('Voor beginners, 10 minuten');
});

test('US2: een mislukte opslag is te zien en "Opslaan" herstelt hem', async ({ browser }) => {
  const { api, course, page } = await setup(browser, 'US2-fout');
  const name = uniqueName('US2-021 toch opgeslagen');
  const save = page.locator('[data-test="save"]');
  await page.route('**/api/organisation/courses/*/details', (route) => route.abort());

  const menu = await openCourseMenu(page);
  await menu.getByRole('textbox', { name: 'Titel' }).fill(name);
  await expect(menu.locator('[data-test="details-state"]')).toHaveText('Niet opgeslagen. Probeer het opnieuw.');
  await expect(save).toHaveText('Opslaan');
  await save.click();
  await expect(save).toHaveText('Opgeslagen');
  expect((await (await api.get(`/api/organisation/courses/${course.id}`)).json()).name).toBe(name);
});

test('US2: Ctrl+Z draait getypte tekst terug, ook na het opslaan', async ({ browser }) => {
  const { course, page } = await setup(browser, 'US2-undo');
  const menu = await openCourseMenu(page);
  const title = menu.getByRole('textbox', { name: 'Titel' });
  await title.press('End');
  await page.keyboard.type('X');
  await expect(title).toHaveValue(`${course.name}X`);
  await expect(menu.locator('[data-test="details-state"]')).toHaveText('Opgeslagen');
  await page.keyboard.press('Control+z');
  await expect(title).toHaveValue(course.name);

  // Ongedaan maken op het canvas verandert de titel niet (FR-029a).
  await title.fill('Andere titel');
  await expect(menu.locator('[data-test="details-state"]')).toHaveText('Opgeslagen');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Ongedaan maken' })).toBeDisabled();
  await page.keyboard.press('Control+z');
  await expect(page.locator('[data-test="course-menu"]')).toContainText('Andere titel');
});
