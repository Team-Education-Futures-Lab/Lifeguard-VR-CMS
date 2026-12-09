import { test, expect } from '@playwright/test';
import { createTracker } from '../../helpers/org-api.js';
import { publishNewVersion, takenOverRow } from '../../helpers/references.js';
import { libraryCard } from '../../helpers/sharing.js';
import { libraryOfB, tabCount } from './helpers.js';

// Spec 016, US1, US2, US6: drie tabbladen met aantallen, het tabblad in de link, oude links en de
// melding op "Overgenomen".

const t = createTracker();
test.afterEach(() => t.cleanup());

test('US1: het menu en de drie tabbladen met aantallen', async ({ browser }) => {
  test.setTimeout(240_000);
  const { page, taken, other, own } = await libraryOfB(t, browser, 'tabs');
  await page.goto('/');
  await expect(page).toHaveURL(/\/course-library\?tab=mine$/);

  const menu = page.getByRole('navigation', { name: 'Hoofdmenu', exact: true });
  await expect(menu.getByRole('link')).toHaveText(['Cursusbibliotheek', 'Videobibliotheek', 'Klassikale les', 'Huisstijl', 'Quest koppelen']);
  await expect(page.getByRole('tab')).toHaveText([/^Mijn cursussen/, /^Overgenomen cursussen/, /^Publieke cursussen/]);
  await expect(tabCount(page, 'mine')).toHaveText('1');
  await expect(tabCount(page, 'taken-over')).toHaveText('1');
  // Ontdekken telt de gedeelde cursussen van anderen: minstens die van A en C (andere tests delen ook).
  await expect.poll(async () => Number(await tabCount(page, 'discover').textContent())).toBeGreaterThanOrEqual(2);

  await expect(page.locator('li.row').filter({ hasText: own.name })).toBeVisible();
  await page.locator('[data-test="tab-taken-over"]').click();
  await expect(page).toHaveURL(/tab=taken-over/);
  await expect(takenOverRow(page, taken.course.name)).toBeVisible();
  await page.locator('[data-test="tab-discover"]').click();
  await expect(libraryCard(page, other.course.name)).toBeVisible();

  // De terugknop gaat naar het vorige tabblad.
  await page.goBack();
  await expect(page.locator('[data-test="tab-taken-over"]')).toHaveAttribute('aria-selected', 'true');

  // Toetsenbord: pijltjes en Home.
  await page.locator('[data-test="tab-taken-over"]').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page).toHaveURL(/tab=discover/);
  await page.keyboard.press('Home');
  await expect(page).toHaveURL(/tab=mine/);
  await expect(page.locator('[data-test="tab-mine"]')).toBeFocused();
});

test('US2: oude links blijven werken', async ({ browser }) => {
  test.setTimeout(240_000);
  const { page, own } = await libraryOfB(t, browser, 'links');
  await page.goto('/courses');
  await expect(page).toHaveURL(/\/course-library\?tab=mine$/);
  await expect(page.locator('li.row').filter({ hasText: own.name })).toBeVisible();

  await page.goto('/course-library?tab=onbekend');
  await expect(page).toHaveURL(/tab=mine$/);

  // De editor blijft op /courses/:id; "Cursusbibliotheek" is daar actief.
  await page.goto(`/courses/${own.id}`);
  await expect(
    page.getByRole('navigation', { name: 'Hoofdmenu', exact: true }).getByRole('link', { name: 'Cursusbibliotheek' }),
  ).toHaveAttribute('aria-current', 'page');
  await page.getByTitle('Terug naar de cursusbibliotheek').click();
  await expect(page).toHaveURL(/\/course-library\?tab=mine$/);
});

test('US6: de melding van een nieuwe versie op het tabblad "Overgenomen"', async ({ browser }) => {
  test.setTimeout(240_000);
  const { page, taken } = await libraryOfB(t, browser, 'melding');
  await page.goto('/course-library?tab=mine');
  await expect(page.locator('[data-test="tab-notice-count"]')).toHaveCount(0);

  expect(await publishNewVersion(taken.api, taken.course.id, 'Wat doe je nu?')).toBe(2);
  await page.reload();
  await expect(page.locator('[data-test="tab-notice-count"]')).toHaveText('1');
  await expect(page.locator('[data-test="notice-count"]')).toHaveText('1');
  await expect(page.locator('[data-test="tab-taken-over"]')).toHaveAttribute('aria-label', /1 cursus met een nieuwe versie/);

  await page.locator('[data-test="tab-taken-over"]').click();
  await takenOverRow(page, taken.course.name).locator('button.cc-main').click();
  const details = page.getByRole('dialog', { name: taken.course.name });
  await details.locator('[data-test="keep-version"]').click();
  await details.locator('[data-test="details-close"]').click();
  await expect(page.locator('[data-test="tab-notice-count"]')).toHaveCount(0);
});
