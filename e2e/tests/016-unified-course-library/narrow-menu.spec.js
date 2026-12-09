import { test, expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { createTracker } from '../../helpers/org-api.js';

// Spec 016, US8: de menubalk past op een smal scherm, met een menuknop tot 900 px.

const t = createTracker();
test.afterEach(() => t.cleanup());

test('US8: menuknop op 375 px, gewone menubalk op 1280 px', async ({ browser }) => {
  const b = await t.organisation({ name: uniqueName('E2E-016-smal') });
  const page = await t.pageAs(browser, b.loginCode);

  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/course-library');
  // Niets loopt buiten het scherm (SC-002).
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await expect(page.getByRole('navigation', { name: 'Hoofdmenu', exact: true })).toBeHidden();

  const button = page.locator('[data-test="menu-button"]');
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  const panel = page.locator('[data-test="menu-panel"]');
  await expect(panel.getByRole('link')).toHaveText(['Cursusbibliotheek', 'Videobibliotheek', 'Klassikale les', 'Huisstijl', 'Quest koppelen']);
  await expect(panel.getByRole('button', { name: 'Uitloggen' })).toBeVisible();

  // Escape sluit en zet de focus terug.
  await page.keyboard.press('Escape');
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await expect(button).toBeFocused();

  // Een keuze sluit het menu.
  await button.click();
  await panel.getByRole('link', { name: 'Videobibliotheek' }).click();
  await expect(page).toHaveURL(/\/videos$/);
  await expect(page.getByRole('heading', { name: 'Videobibliotheek' })).toBeVisible();
  await expect(button).toHaveAttribute('aria-expanded', 'false');

  // Breed scherm: de gewone menubalk, geen menuknop.
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(button).toBeHidden();
  await expect(page.getByRole('navigation', { name: 'Hoofdmenu', exact: true })).toBeVisible();
});
