import { test, expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { createTracker } from '../../helpers/org-api.js';
import { takenOverRow } from '../../helpers/references.js';
import { libraryCard, openCourseLibrary } from '../../helpers/sharing.js';
import { libraryOfB } from './helpers.js';

// Spec 016, US5, US7: zoeken en filters per tabblad, lege tabbladen en de laatste keuze onthouden
// tijdens de sessie.

const t = createTracker();
test.afterEach(() => t.cleanup());

test('US5: zoeken, filters en "N van M cursussen" per tabblad', async ({ browser }) => {
  test.setTimeout(240_000);
  const { page, taken, other, own } = await libraryOfB(t, browser, 'filter');

  // Mijn cursussen: status en zoeken.
  await page.goto('/course-library?tab=mine');
  await page.locator('[data-test="status-filter"]').selectOption('published');
  await expect(page.locator('[data-test="no-results"]')).toContainText('Geen cursussen gevonden');
  await page.locator('[data-test="clear-filters"]').click();
  await expect(page.locator('li.row').filter({ hasText: own.name })).toBeVisible();
  await page.locator('[data-test="search"]').fill('bestaat-niet');
  await expect(page.locator('[data-test="result-count"]')).toHaveText('0 van 1 cursus');

  // Overgenomen: eigen zoekveld, filter op de organisatie via de kaart.
  await page.locator('[data-test="tab-taken-over"]').click();
  await expect(page.locator('[data-test="tab-taken-over"]')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('[data-test="search"]')).toHaveValue('');
  await takenOverRow(page, taken.course.name).locator('.cc-origin-filter').click();
  await expect(page.locator('[data-test="owner-filter"]')).toContainText(`Organisatie: ${taken.org.name}`);
  await expect(page.locator('[data-test="result-count"]')).toHaveText('1 van 1 cursus');

  // Ontdekken: zoeken op de organisatie.
  await page.locator('[data-test="tab-discover"]').click();
  await expect(page.locator('[data-test="tab-discover"]')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('[data-test="sort"]')).toBeVisible(); // alleen Ontdekken heeft sorteren
  await page.locator('[data-test="search"]').fill(other.org.name);
  await expect(libraryCard(page, other.course.name)).toBeVisible();
  await expect(libraryCard(page, taken.course.name)).toHaveCount(0);
});

test('US7: tabblad en filters blijven bewaard, ook na de editor; na uitloggen niet', async ({ browser }) => {
  test.setTimeout(240_000);
  const { page, own, other } = await libraryOfB(t, browser, 'onthoud');
  await openCourseLibrary(page);
  await page.locator('[data-test="search"]').fill(other.org.name);
  await page.locator('[data-test="tab-mine"]').click();
  await expect(page.locator('[data-test="status-filter"]')).toBeVisible(); // alleen Mijn cursussen heeft de status
  await expect(page.locator('[data-test="search"]')).toHaveValue('');
  await page.locator('[data-test="search"]').fill(own.name);

  // Naar de editor en terug: "Mijn cursussen" met de zoekterm.
  await page.locator('li.row').filter({ hasText: own.name }).locator('.cc-main').click();
  await expect(page).toHaveURL(/\/courses\/\d+$/);
  await page.getByTitle('Terug naar de cursusbibliotheek').click();
  await expect(page).toHaveURL(/tab=mine$/);
  await expect(page.locator('[data-test="search"]')).toHaveValue(own.name);

  // Via het menu, zonder tabblad in de link: het laatste tabblad met zijn zoekterm.
  await page.locator('[data-test="tab-discover"]').click();
  await expect(page.locator('[data-test="search"]')).toHaveValue(other.org.name);
  await page.goto('/videos');
  await page.getByRole('navigation', { name: 'Hoofdmenu', exact: true }).getByRole('link', { name: 'Cursusbibliotheek' }).click();
  await expect(page).toHaveURL(/tab=discover$/);
  await expect(page.locator('[data-test="search"]')).toHaveValue(other.org.name);

  // Uitloggen: niets meer bewaard.
  await page.locator('.org-logout').click();
  await expect(page).toHaveURL(/\/login/);
  expect(await page.evaluate(() => Object.keys(sessionStorage).filter((k) => k.startsWith('courseLibrary:')))).toEqual([]);
});

test('lege tabbladen helpen verder', async ({ browser }) => {
  const b = await t.organisation({ name: uniqueName('E2E-016-leeg') });
  const page = await t.pageAs(browser, b.loginCode);
  await page.goto('/course-library?tab=mine');
  await expect(page.locator('[data-test="empty-mine"]')).toContainText('Er zijn nog geen eigen cursussen.');
  await expect(page.locator('[data-test="empty-new-course"]')).toBeVisible();
  await page.locator('[data-test="empty-mine"] [data-test="empty-discover"]').click();
  await expect(page).toHaveURL(/tab=discover$/);
  await page.goto('/course-library?tab=taken-over');
  await expect(page.locator('[data-test="empty-taken-over"]')).toContainText('Je hebt nog geen cursussen van andere organisaties overgenomen.');
});
