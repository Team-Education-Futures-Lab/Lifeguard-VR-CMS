import { test, expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { createTracker, NEW_PASSWORD, TEST_PASSWORD } from '../../helpers/org-api.js';

// Spec 025 US4: het oogje bij het wachtwoord en de waarschuwing over het doorgeven (contracts/ui.md § 5).

test.use({ storageState: 'playwright/.auth/admin.json' });

const t = createTracker();
test.afterEach(() => t.cleanup());

const warnings = (page) => page.locator('[data-test="handover-warning"]');

test('een nieuwe organisatie: wachtwoord tonen met het toetsenbord, verbeteren en aanmaken', async ({ page }) => {
  const name = uniqueName('E2E-025-org');
  t.trackName(name);
  await page.goto('/admin/organisations/new');
  await page.getByRole('textbox', { name: 'Naam' }).fill(name);
  await expect(page.getByRole('textbox', { name: 'Code' })).toHaveValue(name.toUpperCase());
  const password = page.getByRole('textbox', { name: 'Wachtwoord' });
  await password.fill('kort');
  await expect(password).toHaveAttribute('type', 'password');

  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Wachtwoord tonen' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(password).toHaveAttribute('type', 'text');
  await expect(page).toHaveURL(/organisations\/new$/);

  await password.press('Enter');
  await expect(page.getByText('Het wachtwoord moet minimaal')).toBeVisible();
  await expect(password).toHaveValue('kort');
  await expect(password).toHaveAttribute('type', 'text');

  const warning = await warnings(page).boundingBox();
  const button = page.getByRole('button', { name: 'Aanmaken' });
  expect(warning.y + warning.height).toBeLessThanOrEqual((await button.boundingBox()).y);
  await password.fill(TEST_PASSWORD);
  await button.click();
  await expect(page).toHaveURL(/\/admin$/);
  await t.login(name.toUpperCase(), TEST_PASSWORD);
});

test('een bestaande organisatie: nieuw wachtwoord en één waarschuwing', async ({ page }) => {
  const org = await t.organisation({ name: uniqueName('E2E-025-wijzig') });
  await page.goto(`/admin/organisations/${org.id}`);
  await expect(warnings(page)).toHaveCount(1); // sinds spec 026 alleen bij het wachtwoord
  const password = page.getByRole('textbox', { name: 'Nieuw wachtwoord' });
  await page.getByRole('button', { name: 'Wachtwoord tonen' }).click();
  await expect(password).toHaveValue('');
  await password.fill(NEW_PASSWORD);
  await expect(password).toHaveAttribute('type', 'text');
  await page.getByRole('button', { name: 'Wachtwoord instellen' }).click();
  await expect(page.getByText('Nieuw wachtwoord ingesteld')).toBeVisible();
  await expect(password).toHaveValue('');
  await expect(password).toHaveAttribute('type', 'password');
  await t.login(org.loginCode, NEW_PASSWORD);

  await page.setViewportSize({ width: 375, height: 667 });
  for (const warning of await warnings(page).all()) {
    expect(await warning.evaluate((el) => getComputedStyle(el).borderTopWidth)).toBe('2px');
    const box = await warning.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(375);
  }
});
