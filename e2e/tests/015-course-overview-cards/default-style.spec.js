import { test, expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { ADMIN_STATE, BASE, createTracker } from '../../helpers/org-api.js';

// Spec 015, US4 (quickstart 12–14): de NRZ is de standaardhuisstijl.

const t = createTracker();
test.afterEach(() => t.cleanup());

const cssVar = (page, name) =>
  page.evaluate((n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim().toLowerCase(), name);

test('US4: volledig NRZ-logo op de inlogpagina van organisaties en van de beheerder', async ({ browser }) => {
  const context = await browser.newContext({ baseURL: BASE, ignoreHTTPSErrors: true, storageState: { cookies: [], origins: [] } });
  const page = await context.newPage();
  for (const path of ['/login', '/admin/login']) {
    await page.goto(path);
    const logo = page.locator('[data-test="auth-logo"]');
    await expect(logo).toHaveAttribute('src', '/default-logo-full.png');
    await expect.poll(() => logo.evaluate((el) => el.naturalWidth)).toBeGreaterThan(0);
  }
  await context.close();
});

test('US4: NRZ-schild en -kleuren zonder eigen huisstijl; eigen kleuren blijven', async ({ browser }) => {
  const plain = await t.organisation({ name: uniqueName('E2E-015-stijl-A') });
  const page = await t.pageAs(browser, plain.loginCode);
  await page.goto('/courses');
  await expect.poll(() => cssVar(page, '--brand')).toBe('#0e4194');
  expect(await cssVar(page, '--brand-2')).toBe('#009fe3');
  expect(await cssVar(page, '--brand-2-ink')).toBe('#111418');
  await expect(page.locator('.topbar img').first()).toHaveAttribute('src', '/default-logo.png');

  const styled = await t.organisation({ name: uniqueName('E2E-015-stijl-B') });
  const api = await t.login(styled.loginCode);
  const saved = await api.put('/api/organisation/style', { data: { primaryColour: '#AA3300', secondaryColour: '#225511' } });
  expect(saved.status()).toBe(200);
  const own = await t.pageAs(browser, styled.loginCode);
  await own.goto('/courses');
  await expect.poll(() => cssVar(own, '--brand')).toBe('#aa3300');
  expect(await cssVar(own, '--brand-2')).toBe('#225511');
});

test('US4: het NRZ-schild in de beheeromgeving', async ({ browser }) => {
  const context = await browser.newContext({ baseURL: BASE, ignoreHTTPSErrors: true, storageState: ADMIN_STATE });
  const page = await context.newPage();
  await page.goto('/admin');
  await expect(page.locator('.logo-tile img')).toHaveAttribute('src', '/default-logo.png');
  await context.close();
});
