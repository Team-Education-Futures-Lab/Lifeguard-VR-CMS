import { test, expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { createTracker, TEST_PASSWORD } from '../../helpers/org-api.js';

// Spec 025 US3: de knoppen tussen de twee inlogschermen (contracts/ui.md § 4).

const t = createTracker();
test.afterEach(() => t.cleanup());

test('met dezelfde soort knop heen en terug tussen de twee inlogschermen', async ({ browser }) => {
  const page = await (await t.browserContext(browser)).newPage();
  await page.goto('/login');
  const admin = page.locator('[data-test="admin-login-link"]');
  const back = page.locator('[data-test="organisation-login-link"]');
  const submit = page.getByRole('button', { name: 'Inloggen' });
  for (const size of [{ width: 1366, height: 650 }, { width: 375, height: 667 }]) {
    await page.setViewportSize(size);
    await expect(admin).toHaveText('Beheerder? Log hier in');
    expect(await admin.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    const [a, s] = [await admin.boundingBox(), await submit.boundingBox()];
    expect(a.y).toBeGreaterThan(s.y + s.height);
    // Minder opvallend: wit, terwijl "Inloggen" de hoofdkleur heeft.
    const colour = (locator) => locator.evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(await colour(admin)).toBe('rgb(255, 255, 255)');
    expect(await colour(submit)).not.toBe('rgb(255, 255, 255)');
  }
  await admin.click();
  await expect(page).toHaveURL(/\/admin\/login$/);
  await expect(page.getByRole('heading', { name: 'Inloggen als beheerder' })).toBeVisible();
  await expect(back).toHaveText('Organisatie? Log hier in');
  // Na de klik kan de muis op deze knop staan; dan heeft hij de hoverkleur.
  await page.mouse.move(0, 0);
  await expect(back).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await back.click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('heading', { name: 'Inloggen', exact: true })).toBeVisible();
});

test('Enter logt in als organisatie', async ({ browser }) => {
  const org = await t.organisation({ name: uniqueName('E2E-025-login') });
  const page = await (await t.browserContext(browser)).newPage();
  await page.goto('/login');
  await page.getByRole('textbox', { name: 'Organisatiecode' }).fill(org.loginCode);
  await page.getByRole('textbox', { name: 'Wachtwoord' }).fill(TEST_PASSWORD);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/course-library/);
});
