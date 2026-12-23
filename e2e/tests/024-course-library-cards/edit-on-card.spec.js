import { test, expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { createTracker } from '../../helpers/org-api.js';
import { createCourse } from '../../helpers/course.js';
import { addReference, openTakenOver, takenOverRow } from '../../helpers/references.js';
import { ownCard, sharedWithB } from './helpers.js';

// Spec 024, US5: titel en beschrijving van een eigen cursus wijzigen op de card.

const t = createTracker();
test.afterEach(() => t.cleanup());

const LIBRARY = /\/course-library\?tab=mine$/;
const field = (page, name) => page.locator(`[data-test="${name}-input"]`);

test('titel en beschrijving wijzigen zonder de editor; de nieuwe tekst is meteen live', async ({ browser }) => {
  test.setTimeout(120_000);
  const { shared, api } = await sharedWithB(t, browser, 'tekst');
  const { page, course } = shared;
  await page.goto('/course-library?tab=mine');
  const card = ownCard(page, course.name);
  const before = await card.locator('.course-card').boundingBox();

  // Titel: Enter bewaart. De card houdt haar hoogte, ook met het tekstvak open.
  await card.locator('[data-test="edit-name"]').click();
  await expect(field(page, 'name')).toBeFocused();
  await expect(field(page, 'name')).toHaveValue(course.name);
  expect((await page.locator('.course-card').first().boundingBox()).height).toBe(before.height);
  const name = uniqueName('024 nieuwe titel');
  await field(page, 'name').fill(name);
  await page.keyboard.press('Enter');
  const renamed = ownCard(page, name);
  await expect(renamed.locator('[data-test="edit-name"]')).toBeFocused();
  // Zonder knop of melding live, ook voor andere organisaties.
  const live = async () => (await (await api.get('/api/organisation/course-library')).json()).courses.find((c) => c.id === course.id);
  await expect.poll(async () => (await live()).name).toBe(name);
  await expect(renamed.locator('[data-test="publication-status"]')).toHaveText('Gepubliceerd');

  // Beschrijving: ernaast klikken bewaart en opent de editor niet. Escape bewaart niet.
  await renamed.locator('[data-test="edit-description"]').click();
  await field(page, 'description').fill('Een nieuwe beschrijving.');
  await renamed.locator('.cc-logo').click();
  await expect(renamed.locator('[data-test="description"]')).toHaveText('Een nieuwe beschrijving.');
  await expect(page).toHaveURL(LIBRARY);
  await renamed.locator('[data-test="edit-description"]').click();
  await field(page, 'description').fill('Toch niet.');
  await page.keyboard.press('Escape');
  await expect(renamed.locator('[data-test="description"]')).toHaveText('Een nieuwe beschrijving.');

  // De card toont de tekst al vóór het bewaren klaar is; herladen kan pas daarna.
  await expect.poll(async () => (await live()).description).toBe('Een nieuwe beschrijving.');
  await page.reload();
  await expect(renamed.locator('[data-test="description"]')).toHaveText('Een nieuwe beschrijving.');
  expect(await live()).toMatchObject({ name, description: 'Een nieuwe beschrijving.' });
});

test('meteen doorklikken naar de editor toont de nieuwe titel, ook als bewaren traag is', async ({ browser }) => {
  test.setTimeout(90_000);
  const org = await t.organisation({ name: uniqueName('E2E-024-door') });
  const api = await t.login(org.loginCode);
  const { name } = await createCourse(api, { name: uniqueName('024 oude titel') });
  const page = await t.pageAs(browser, org.loginCode);
  await page.goto('/course-library?tab=mine');
  await page.route('**/details', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    await route.continue();
  });
  await ownCard(page, name).locator('[data-test="edit-name"]').click();
  await field(page, 'name').fill('Snelle titel');
  await page.locator('.cc-open').click();
  await expect(page).toHaveURL(/\/courses\/\d+$/);
  await expect(page.getByText('Snelle titel').first()).toBeVisible();
});

test('de teksten zien er hetzelfde uit als op een card die niet te wijzigen is', async ({ browser }) => {
  test.setTimeout(120_000);
  const { shared, b, api } = await sharedWithB(t, browser, 'zelfde');
  await addReference(api, shared.course.id);
  const pageB = await t.pageAs(browser, b.loginCode);
  await shared.page.goto('/course-library?tab=mine');
  await openTakenOver(pageB);
  const look = (locator) =>
    locator.evaluate((el) => {
      const s = getComputedStyle(el);
      const { width, height } = el.getBoundingClientRect();
      return [s.fontSize, s.fontWeight, s.lineHeight, s.color, Math.round(width), Math.round(height)];
    });
  for (const width of [1280, 375]) {
    for (const p of [shared.page, pageB]) await p.setViewportSize({ width, height: 800 });
    const own = ownCard(shared.page, shared.course.name);
    const other = takenOverRow(pageB, shared.course.name);
    // Breedte en hoogte van de knop om de naam verschillen; de letters niet.
    expect((await look(own.locator('[data-test="name"]'))).slice(0, 4)).toEqual((await look(other.locator('.cc-main'))).slice(0, 4));
    expect(await look(own.locator('[data-test="description"]'))).toEqual(await look(other.locator('.cc-text')));
    await shared.page.mouse.move(0, 0);
    await expect(own.locator('.pencil').first()).toHaveCSS('opacity', '0');
  }
});
