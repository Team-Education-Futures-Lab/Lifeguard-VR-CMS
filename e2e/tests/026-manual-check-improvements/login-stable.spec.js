import { test, expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { createTracker } from '../../helpers/org-api.js';
import { boxes } from './helpers.js';

// Spec 026, US5: het inlogblok staat op beide schermen op dezelfde plek en niets verspringt.

test.use({ storageState: { cookies: [], origins: [] } });

const t = createTracker();
test.afterEach(() => t.cleanup());

const message = (page) => page.locator('[data-test="auth-message"]');
const places = (page) =>
  boxes(page, ['.auth-card', '[data-test="auth-logo"]', '.field:nth-of-type(1) input', '.password-field input', '.btn-primary', 'a.btn']);
/** De melding staat onder het blok en past op de pagina. */
async function expectBelow(page) {
  const card = await page.locator('.auth-card').boundingBox();
  const box = await message(page).boundingBox();
  expect(box.y).toBeGreaterThanOrEqual(card.y + card.height);
  expect(box.x).toBeGreaterThanOrEqual(card.x);
  expect(await page.evaluate(() => {
    const el = document.querySelector('[data-test="auth-message"]').getBoundingClientRect();
    const area = document.querySelector('.auth-page').getBoundingClientRect();
    return el.bottom <= area.bottom && el.right <= area.right;
  })).toBe(true);
}
const answer = (page, status, text) =>
  page.route('**/api/auth/*/login', (route) =>
    route.fulfill({ status, contentType: 'application/json', body: JSON.stringify({ error: { code: 'e2e', message: text } }) }));
const LONGEST = 'Er ging iets mis. Probeer het later opnieuw.';

for (const size of [{ width: 1366, height: 650 }, { width: 375, height: 667 }]) {
  test(`niets verspringt op beide inlogschermen, bij geen enkele melding (${size.width} px)`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto('/login');
    await expect(page.locator('[data-test="auth-logo"]')).toHaveJSProperty('complete', true);
    const start = await places(page);

    for (const path of ['/login', '/admin/login']) {
      await page.goto(path);
      await expect(page.locator('[data-test="auth-logo"]')).toHaveJSProperty('complete', true);
      expect(await places(page)).toEqual(start);

      const submit = async () => {
        for (const input of await page.locator('.auth-card input').all()) await input.fill('bestaat-niet');
        await page.getByRole('button', { name: 'Inloggen' }).click();
      };
      // Een verkeerd wachtwoord, met het antwoord van de echte server.
      await submit();
      await expect(message(page).getByRole('alert')).toContainText('onjuist');
      expect(await places(page)).toEqual(start);

      for (const [status, text] of [[429, 'Te veel pogingen. Probeer het over een minuut opnieuw.'], [500, LONGEST]]) {
        await answer(page, status, text);
        await submit();
        await expect(message(page)).toHaveText(text);
        expect(await places(page)).toEqual(start);
        await expectBelow(page);
        await page.unroute('**/api/auth/*/login');
      }

      // De fout is weg zodra er een nieuwe poging loopt.
      let release;
      const gate = new Promise((resolve) => (release = resolve));
      await page.route('**/api/auth/*/login', async (route) => {
        await gate;
        await route.abort();
      });
      await submit();
      await expect(message(page)).toHaveText('');
      expect(await places(page)).toEqual(start);
      release();
      await page.unrouteAll({ behavior: 'wait' });

      await page.goto(`${path}?reason=expired`);
      await expect(message(page).getByRole('status')).toHaveText('Je sessie is verlopen. Log opnieuw in.');
      expect(await places(page)).toEqual(start);
      await expectBelow(page);
    }

    // Heen en weer met de knoppen, zonder de pagina te laden.
    await page.goto('/login');
    await page.locator('[data-test="admin-login-link"]').click();
    await expect(page.getByRole('heading', { name: 'Inloggen als beheerder' })).toBeVisible();
    expect(await places(page)).toEqual(start);
    await page.locator('[data-test="organisation-login-link"]').click();
    await expect(page.getByRole('heading', { name: 'Inloggen', exact: true })).toBeVisible();
    expect(await places(page)).toEqual(start);
  });
}

test('na uitloggen staat er geen melding, bij organisatie en beheerder', async ({ browser, page }) => {
  const org = await t.organisation({ name: uniqueName('E2E-026-uit') });
  const orgPage = await t.pageAs(browser, org.loginCode);
  await orgPage.goto('/course-library');
  await orgPage.getByRole('button', { name: 'Uitloggen' }).first().click();
  await expect(orgPage).toHaveURL(/\/login$/);
  await expect(message(orgPage)).toHaveText('');

  // Een eigen sessie, zodat admin.json blijft werken.
  await page.goto('/admin/login');
  await page.getByRole('textbox', { name: 'Gebruikersnaam' }).fill(process.env.E2E_ADMIN_LOGIN);
  await page.getByRole('textbox', { name: 'Wachtwoord' }).fill(process.env.E2E_ADMIN_PASSWORD);
  await page.getByRole('button', { name: 'Inloggen' }).click();
  await page.getByRole('button', { name: 'Uitloggen' }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
  await expect(message(page)).toHaveText('');
});
