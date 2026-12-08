import { test, expect } from '@playwright/test';
import { createTracker } from '../../helpers/org-api.js';
import { takenOverRow } from '../../helpers/references.js';
import { libraryCard, openCourseLibrary } from '../../helpers/sharing.js';
import { libraryOfB, tabCount } from './helpers.js';

// Spec 016, US3, US4: dezelfde kaart in "Ontdekken", "Al overgenomen" met "Bekijken", eigen cursussen
// niet in "Ontdekken" en wie een eigen cursus overnam.

const t = createTracker();
test.afterEach(() => t.cleanup());

test('US3/US4: kaarten, "Al overgenomen" en "Bekijken"', async ({ browser }) => {
  test.setTimeout(240_000);
  const { b, page, taken, other } = await libraryOfB(t, browser, 'ontdek');
  await openCourseLibrary(page);

  // Dezelfde kaart als op de andere tabbladen.
  const card = libraryCard(page, other.course.name);
  await expect(card.locator('.course-card')).toBeVisible();
  await expect(card.locator('[data-test="shared-by"]')).toHaveText(`Gedeeld door ${other.org.name}`);
  await expect(card.locator('[data-test="owner-logo"]')).toBeVisible();
  await expect(card).toContainText('Op de Quest: versie 1');
  await expect(card.locator('[data-test="already-taken-over"]')).toHaveCount(0);

  // De overgenomen cursus blijft op zijn plek, met "Al overgenomen"; "Bekijken" staat alleen in het venster.
  const takenCard = libraryCard(page, taken.course.name);
  await expect(takenCard.locator('[data-test="already-taken-over"]')).toHaveText('Al overgenomen');
  await expect(takenCard.locator('[data-test="view-taken-over"]')).toHaveCount(0);
  await takenCard.locator('button.cc-main').click();
  await page.getByRole('dialog', { name: taken.course.name }).locator('[data-test="view-taken-over"]').click();
  await expect(page).toHaveURL(/tab=taken-over$/);
  await expect(page.getByRole('dialog', { name: taken.course.name })).toBeVisible();
  await page.keyboard.press('Escape');

  // Overnemen vanuit "Ontdekken": het aantal op "Overgenomen" gaat omhoog.
  await page.locator('[data-test="tab-discover"]').click();
  await libraryCard(page, other.course.name).locator('button.cc-main').click();
  const details = page.getByRole('dialog', { name: other.course.name });
  await details.locator('[data-test="add-course"]').click();
  await page.getByRole('button', { name: 'Toevoegen', exact: true }).click();
  await expect(page.getByText('Cursus toegevoegd aan jouw cursussen')).toBeVisible();
  await expect(details.locator('[data-test="already-taken-over"]')).toBeVisible();
  await details.locator('[data-test="details-close"]').click();
  await expect(libraryCard(page, other.course.name).locator('[data-test="already-taken-over"]')).toBeVisible();
  await expect(tabCount(page, 'taken-over')).toHaveText('2');
  await page.locator('[data-test="tab-taken-over"]').click();
  await expect(takenOverRow(page, other.course.name)).toBeVisible();

  // De eigenaar (C): de eigen cursus niet in "Ontdekken", wel onder "Mijn cursussen" met wie hem overnam.
  await openCourseLibrary(other.page);
  await expect(libraryCard(other.page, other.course.name)).toHaveCount(0);
  await other.page.locator('[data-test="tab-mine"]').click();
  const receivers = other.page.locator('li.row').filter({ hasText: other.course.name }).locator('[data-test="course-receivers"]');
  await expect(receivers).toHaveText('Overgenomen door 1 organisatie');
  await expect(receivers).toHaveAttribute('aria-label', `Overgenomen door: ${b.name}`);
});
