import { test, expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { createTracker } from '../../helpers/org-api.js';
import { createCompleteCourse, createCourse, publishCourse } from '../../helpers/course.js';
import { addReference } from '../../helpers/references.js';
import { availability, ownCard, pickOnCard, sharedWithB, visibleTo } from './helpers.js';

// Spec 024, US2: zien en wijzigen wie een eigen cursus ziet, op de card.

const t = createTracker();
test.afterEach(() => t.cleanup());

const LIBRARY = /\/course-library\?tab=mine$/;

test('Privé, Publiek, Selectief en weer Privé, zonder de bibliotheek te verlaten', async ({ browser }) => {
  test.setTimeout(150_000);
  const { api, course, page } = await createCompleteCourse(t, browser, '024-card');
  await publishCourse(api, course.id);
  const [b, c] = [await t.organisation({ name: uniqueName('E2E-024-card-B') }), await t.organisation({ name: uniqueName('E2E-024-card-C') })];
  const [apiB, apiC] = [await t.login(b.loginCode), await t.login(c.loginCode)];
  const { name } = course;
  await page.goto('/course-library?tab=mine');
  await expect(availability(page, name)).toHaveText('Privé');

  // Publiek: de video's zijn Privé, dus eerst de bestaande vraag daarover.
  await pickOnCard(page, name, 'public');
  await page.locator('[data-test="warning-continue"]').click();
  await expect(page.getByText('Beschikbaarheid opgeslagen').first()).toBeVisible();
  await expect(availability(page, name)).toHaveText('Publiek');
  expect(await visibleTo(apiB)).toContain(name);

  // Selectief met B: C verliest de toegang, maar gebruikt de cursus niet, dus geen vraag (spec 026, FR-054).
  await addReference(apiB, course.id);
  await pickOnCard(page, name, 'selective');
  const dialog = page.getByRole('dialog', { name: 'Organisaties kiezen' });
  await expect(dialog).toContainText('Jouw organisatie houdt altijd toegang.');
  await expect(dialog.locator('[data-test="availability-save"]')).toBeDisabled();
  await dialog.getByLabel(b.name, { exact: true }).check();
  await dialog.locator('[data-test="availability-save"]').click();
  await expect(availability(page, name)).toHaveText('Selectief');
  expect(await visibleTo(apiC)).not.toContain(name);

  // B heeft hem overgenomen, dus nu wel. Annuleren verandert niets.
  await pickOnCard(page, name, 'private');
  await expect(page.locator('[data-test="restrict-question"]')).toContainText('1 organisatie heeft deze cursus overgenomen.');
  await page.locator('[data-test="restrict-cancel"]').click();
  await expect(availability(page, name)).toHaveText('Selectief');
  expect(await visibleTo(apiB)).toContain(name);
  await pickOnCard(page, name, 'private');
  await page.locator('[data-test="restrict-confirm"]').click();
  await expect(availability(page, name)).toHaveText('Privé');
  expect(await visibleTo(apiB)).not.toContain(name);

  // De card klopt na verversen, de versie is dezelfde en de docent is nooit in de editor geweest.
  await expect(page).toHaveURL(LIBRARY);
  await page.reload();
  await expect(availability(page, name)).toHaveText('Privé');
  const doc = await (await api.get(`/api/organisation/courses/${course.id}`)).json();
  expect(doc).toMatchObject({ status: 'published', publication: { versionNumber: 1 } });
  // Een andere organisatie kan hem niet wijzigen (SC-008).
  const attempt = await apiB.put(`/api/organisation/courses/${course.id}/availability`, { data: { visibility: 'public', accessOrganisationIds: [] } });
  expect(attempt.status()).toBe(404);
});

test('het hele menu is te zien, en een klik ernaast of erin opent de editor niet', async ({ browser }) => {
  test.setTimeout(90_000);
  const org = await t.organisation({ name: uniqueName('E2E-024-menu') });
  const api = await t.login(org.loginCode);
  const names = [];
  for (const letter of ['A', 'B', 'C', 'D', 'E', 'F']) names.unshift((await createCourse(api, { name: uniqueName(`024 menu ${letter}`) })).name);
  const page = await t.pageAs(browser, org.loginCode);

  for (const width of [1280, 901, 375]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/course-library?tab=mine');
    for (const card of [page.locator('li.row').first(), page.locator('li.row').last()]) {
      await card.locator('[data-test="availability-button"]').click();
      const menu = card.locator('[data-test="availability-menu"]');
      await menu.scrollIntoViewIfNeeded();
      // Elke keuze ligt echt bovenop: niets knipt het menu af of ligt eroverheen.
      for (const item of await menu.getByRole('menuitemradio').all()) {
        await expect(item).toBeInViewport({ ratio: 1 });
        expect(
          await item.evaluate((el) => {
            const { left, right, top, bottom } = el.getBoundingClientRect();
            return [[left + 3, top + 3], [right - 3, bottom - 3]].every(([x, y]) => el.contains(document.elementFromPoint(x, y)));
          }),
          `${width} px`,
        ).toBe(true);
      }
      // Op de rand van het menu, tussen de keuzes.
      await menu.click({ position: { x: 3, y: 3 } });
      await expect(page).toHaveURL(LIBRARY);
      await page.keyboard.press('Escape');
    }
  }
});

test('alles met het toetsenbord, met de focus terug op de knop', async ({ browser }) => {
  test.setTimeout(90_000);
  const org = await t.organisation({ name: uniqueName('E2E-024-toets') });
  const b = await t.organisation({ name: uniqueName('E2E-024-toets-B') });
  const api = await t.login(org.loginCode);
  const { name } = await createCourse(api, { name: uniqueName('024 toetsen') });
  const page = await t.pageAs(browser, org.loginCode);
  await page.goto('/course-library?tab=mine');

  // Van de afbeelding via de naam naar de beschikbaarheid; Privé → Selectief.
  await ownCard(page, name).locator('.cc-open').focus();
  await page.keyboard.press('Tab');
  await expect(ownCard(page, name).locator('[data-test="edit-name"]')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(availability(page, name)).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Organisaties kiezen' });
  await dialog.getByLabel(b.name, { exact: true }).focus();
  await page.keyboard.press('Space');
  await dialog.locator('[data-test="availability-save"]').focus();
  await page.keyboard.press('Enter');
  await expect(availability(page, name)).toHaveText('Selectief');
  await expect(availability(page, name)).toBeFocused();
  await expect(page).toHaveURL(LIBRARY);

  // Escape sluit het venster zonder iets te veranderen.
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(availability(page, name)).toBeFocused();
  await expect(availability(page, name)).toHaveText('Selectief');

  // Het is nog een concept, dus B ziet het niet. Een klik naast de knoppen opent wel de editor.
  expect(await visibleTo(await t.login(b.loginCode))).not.toContain(name);
  await ownCard(page, name).locator('.cc-logo').click();
  await expect(page).toHaveURL(/\/courses\/\d+$/);
});

test('een eigen kopie blijft Privé en legt uit waarom', async ({ browser }) => {
  test.setTimeout(120_000);
  const { shared, b, api } = await sharedWithB(t, browser, 'kopie');
  await addReference(api, shared.course.id);
  expect((await api.post(`/api/organisation/course-references/${shared.course.id}/copy`)).status()).toBe(201);
  const page = await t.pageAs(browser, b.loginCode);
  await page.goto('/course-library?tab=mine');
  const button = availability(page, shared.course.name);
  await expect(button).toHaveText('Privé');
  const reason = 'Een aangepaste cursus is alleen voor jouw organisatie en kan niet gedeeld worden.';
  await expect(button).toHaveAccessibleDescription(reason); // de snelle tooltip van spec 027
  await button.hover();
  await expect(page.locator('[data-test="quick-tooltip"]')).toHaveText(reason);
  await button.click({ force: true });
  await expect(page.locator('[data-test="availability-menu"]')).toHaveCount(0);
  await expect(page).toHaveURL(LIBRARY);
});
