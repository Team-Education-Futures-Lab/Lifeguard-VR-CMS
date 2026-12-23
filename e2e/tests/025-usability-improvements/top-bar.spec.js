import { test, expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { createTracker } from '../../helpers/org-api.js';

// Spec 025, FR-029 en FR-030: de bovenbalk in de tweede kleur, met schuine vlakken in de hoofdkleur (contracts/ui.md § 6).

const t = createTracker();
test.afterEach(() => t.cleanup());

const PRIMARY = 'rgb(255, 90, 0)';
const SECONDARY = 'rgb(122, 0, 204)';
const style = (locator, property, pseudo) => locator.evaluate((el, [name, p]) => getComputedStyle(el, p)[name], [property, pseudo]);

async function open(browser, name) {
  const org = await t.organisation({ name: uniqueName(name) });
  const api = await t.login(org.loginCode);
  expect((await api.put('/api/organisation/style', { data: { primaryColour: '#ff5a00', secondaryColour: '#7a00cc' } })).ok()).toBe(true);
  const page = await t.pageAs(browser, org.loginCode);
  await page.setViewportSize({ width: 1366, height: 768 });
  return page;
}

test('de balk heeft de tweede kleur; het logo en het actieve item staan op de hoofdkleur', async ({ browser }) => {
  const page = await open(browser, 'E2E-025-BALK');
  const bar = page.locator('.topbar');
  const block = page.locator('.topbar-org');
  const active = bar.locator('.org-nav a.on');
  await page.goto('/quest');
  await expect.poll(() => style(bar, 'backgroundColor')).toBe(SECONDARY);
  expect(await style(block, 'backgroundColor', '::before')).toBe(PRIMARY);
  expect(await style(block, 'clipPath', '::before')).toContain('polygon');
  await expect(active).toHaveText('Quest koppelen');
  expect(await style(active, 'backgroundColor', '::before')).toBe(PRIMARY);
  expect(await style(bar.getByRole('button', { name: 'Uitloggen' }), 'backgroundColor')).toBe('rgb(255, 255, 255)');

  // Op het eerste item loopt het vlak van het logo door, zonder schuine kant ertussen.
  await bar.locator('.org-nav').getByRole('link', { name: 'Cursusbibliotheek' }).click();
  await expect(active).toHaveText('Cursusbibliotheek');
  expect(await style(block, 'clipPath', '::before')).toBe('none');
  const [a, b] = [await block.boundingBox(), await active.boundingBox()];
  expect(Math.abs(a.x + a.width - b.x)).toBeLessThan(1);
});

test('in de beheeromgeving blijft "Uitloggen" in beeld op een telefoon', async ({ browser }) => {
  const context = await browser.newContext({ storageState: 'playwright/.auth/admin.json', viewport: { width: 375, height: 667 } });
  const page = await context.newPage();
  await page.goto('/admin');
  const logout = page.getByRole('button', { name: 'Uitloggen' });
  // Ook op 320 px: daar past het menu met geen enkel lettertype, en schuift het zijwaarts.
  for (const width of [375, 320]) {
    await page.setViewportSize({ width, height: 667 });
    await expect(logout).toBeInViewport({ ratio: 1 });
  }
  await page.getByRole('link', { name: 'Logboek' }).click();
  await expect(page).toHaveURL(/\/admin\/log$/);
  await expect(logout).toBeInViewport({ ratio: 1 });
  await context.close();
});

test('een lange naam past op elke breedte, en de balk blijft even hoog', async ({ browser }) => {
  const page = await open(browser, 'E2E-025-BOVENBALK-MET-EEN-LANGE-NAAM');
  const bar = page.locator('.topbar');
  const block = page.locator('.topbar-org');
  await page.goto('/course-library');
  await expect.poll(() => style(bar, 'backgroundColor')).toBe(SECONDARY);
  for (const width of [1366, 1151, 1150, 1024, 901, 900, 375, 320]) {
    await page.setViewportSize({ width, height: 768 });
    expect((await bar.boundingBox()).height, `${width} px`).toBe(56);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `${width} px`).toBe(true);
    const box = await block.boundingBox();
    if (width > 900) {
      const last = await bar.locator('.org-nav a').last().boundingBox();
      const logout = await bar.locator('.org-logout').boundingBox();
      expect(last.x + last.width, `${width} px`).toBeLessThanOrEqual(logout.x);
    } else {
      // Zonder menu in de balk heeft het vlak van het logo altijd zijn schuine kant.
      expect(await style(block, 'clipPath', '::before'), `${width} px`).toContain('polygon');
      expect(box.x + box.width, `${width} px`).toBeLessThanOrEqual((await page.locator('[data-test="menu-button"]').boundingBox()).x);
    }
  }
});
