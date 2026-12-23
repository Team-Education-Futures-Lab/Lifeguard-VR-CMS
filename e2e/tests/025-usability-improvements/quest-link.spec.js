import { test, expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { createTracker } from '../../helpers/org-api.js';

// Spec 025 US1: "Quest koppelen" met QR-code, koppelcode en uitleg in één oogopslag (contracts/ui.md § 2).

const t = createTracker();
test.afterEach(() => t.cleanup());

async function openLink(browser, tag, size) {
  const org = await t.organisation({ name: uniqueName(`E2E-025-${tag}`) });
  const page = await t.pageAs(browser, org.loginCode);
  await page.setViewportSize(size);
  await page.goto('/quest');
  await expect(page.getByLabel('Koppelcode', { exact: true })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  return page;
}
const parts = (page) => ({
  qr: page.locator('.quest-link-qr'),
  code: page.getByLabel('Koppelcode', { exact: true }),
  note: page.getByText('Met deze code log je niet in op deze website.'),
  explanation: page.locator('[data-test="quest-explanation"]'),
});
const noSideways = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

test('op een laptop staat alles in beeld zonder scrollen', async ({ browser }) => {
  const page = await openLink(browser, 'laptop', { width: 1366, height: 650 });
  const { qr, code, note, explanation } = parts(page);
  for (const part of [qr, code, note, explanation]) {
    const box = await part.boundingBox();
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height, await part.evaluate((el) => el.className)).toBeLessThanOrEqual(650);
  }
  expect(Math.round((await qr.boundingBox()).width)).toBe(348); // ongeveer 8 cm (spec 013 FR-005)
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test('breed staat de uitleg rechts, smal staat alles onder elkaar', async ({ browser }) => {
  const page = await openLink(browser, 'breedte', { width: 1024, height: 768 });
  const { qr, code, explanation } = parts(page);
  const box = async (part) => part.boundingBox();
  expect((await box(explanation)).x).toBeGreaterThan((await box(qr)).x + (await box(qr)).width);
  expect((await box(code)).y).toBeGreaterThanOrEqual((await box(qr)).y + (await box(qr)).height);
  expect(await noSideways(page)).toBe(true);

  for (const width of [1023, 375, 320]) {
    await page.setViewportSize({ width, height: 768 });
    const [q, c, e] = [await box(qr), await box(code), await box(explanation)];
    expect(c.y, `${width} px`).toBeGreaterThanOrEqual(q.y + q.height);
    expect(e.y, `${width} px`).toBeGreaterThanOrEqual(c.y + c.height);
    expect(await noSideways(page), `${width} px`).toBe(true);
  }
});

test('een nieuwe koppelcode vervangt de oude', async ({ browser }) => {
  const page = await openLink(browser, 'nieuw', { width: 1366, height: 768 });
  const { code } = parts(page);
  const old = await code.textContent();
  await page.getByRole('button', { name: 'Nieuwe koppelcode maken' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Nieuwe code maken' }).click();
  await expect(page.getByText('Er is een nieuwe koppelcode gemaakt.')).toBeVisible();
  await expect(code).not.toHaveText(old);
});

test('de link bij "Klassikale les" opent de castuitleg in beeld', async ({ browser }) => {
  const page = await openLink(browser, 'casten', { width: 1366, height: 650 });
  await page.goto('/classroom');
  await page.getByRole('link', { name: 'Hoe krijg ik het beeld van de bril op het scherm?' }).click();
  await expect(page.getByLabel('Koppelcode', { exact: true })).toBeVisible();
  await expect(page.locator('#casten')).toHaveAttribute('open', '');
  await expect(page.locator('#casten summary')).toBeInViewport();
});
