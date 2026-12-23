import { test, expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { ADMIN_STATE, createTracker } from '../../helpers/org-api.js';
import { card, expectAvailability, openLibraryAs, pickOnCard, uploadVideos } from '../../helpers/video-upload.js';
import { badgeLook } from './helpers.js';

// Spec 026, US7: de beheerder ziet de beschikbaarheid met dezelfde iconen en kleuren als de organisaties.
test.use({ storageState: ADMIN_STATE });

const t = createTracker();
test.afterEach(() => t.cleanup());

const LABELS = { private: 'Privé', selective: 'Selectief', public: 'Publiek' };
const badge = (locator) => locator.locator('.availability-badge').first();

test('dezelfde kaart, iconen en kleuren in de videolijst, het venster en het logboek', async ({ page, browser }) => {
  test.setTimeout(150_000);
  const owner = await t.organisation({ name: uniqueName('E2E-026-beheer-A') });
  const other = await t.organisation({ name: uniqueName('E2E-026-beheer-B') });
  const orgPage = await openLibraryAs(t, browser, owner);
  const names = Object.fromEntries(Object.entries(LABELS).map(([v, label]) => [v, uniqueName(`026 ${label}`)]));
  await uploadVideos(orgPage, [
    { file: 'valid-512x256.mp4', name: names.private, visibility: 'private' },
    { file: 'valid-512x256.mp4', name: names.selective, visibility: 'selective', organisation: other.name },
    { file: 'valid-512x256.mp4', name: names.public, visibility: 'public' },
  ]);
  const look = {};
  for (const v of Object.keys(LABELS)) look[v] = await badgeLook(badge(card(orgPage, names[v])));
  expect(new Set(Object.values(look).map(String)).size).toBe(3); // drie verschillende

  const row = (name) => page.locator('[data-test="video"]').filter({ hasText: name });
  const dialog = page.getByRole('dialog');
  const detail = { private: `Privé (${owner.name})`, selective: `Selectief ${other.name}`, public: 'Publiek' };
  await page.goto('/admin/videos');
  await page.locator('[data-test="search"]').fill(owner.name);
  for (const [v, label] of Object.entries(LABELS)) {
    await expectAvailability(page, names[v], label);
    expect(await badgeLook(badge(row(names[v])))).toEqual(look[v]);

    await row(names[v]).getByRole('button', { name: `Bekijken: ${names[v]}` }).click();
    const inWindow = dialog.locator('[data-test="availability-text"]');
    await expect(inWindow).toHaveText(detail[v]);
    expect(await badgeLook(badge(inWindow))).toEqual(look[v]);
    await dialog.locator('[data-test="close"]').click();
  }

  // Wijzigen op de kaart: naam, beschrijving en beschikbaarheid, net als in de videobibliotheek.
  await row(names.private).locator('[data-test="edit-description"]').click();
  await page.locator('[data-test="description-input"]').fill('Van de beheerder');
  await page.keyboard.press('Tab');
  await expect(row(names.private).locator('[data-test="description"]')).toHaveText('Van de beheerder');
  await pickOnCard(page, names.private, 'public');
  await expectAvailability(page, names.private, 'Publiek');
  await pickOnCard(page, names.public, 'selective');
  const list = page.getByRole('dialog', { name: 'Organisaties kiezen' });
  await expect(list.getByLabel(other.name, { exact: true })).toBeVisible();
  await expect(list.getByLabel(owner.name, { exact: true })).toHaveCount(0);
  await list.locator('[data-test="availability-cancel"]').click();
  await page.reload();
  await page.locator('[data-test="search"]').fill(owner.name);
  await expect(row(names.private).locator('[data-test="description"]')).toHaveText('Van de beheerder');
  await expectAvailability(page, names.private, 'Publiek');

  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  await page.setViewportSize({ width: 375, height: 667 });
  await expect(row(names.selective)).toBeVisible();
  expect(await fits()).toBe(true);

  // Logboek: oud, pijl, nieuw.
  await page.goto('/admin/log');
  const cell = page.locator('tbody tr').filter({ hasText: names.private }).filter({ hasText: 'beschikbaarheid' }).locator('td').last();
  await expect(cell).toContainText('beschikbaarheid: Privé → Publiek');
  await expect(cell.locator('.availability-badge')).toHaveCount(2);
  expect(await badgeLook(cell.locator('.availability-badge').nth(0))).toEqual(look.private);
  expect(await badgeLook(cell.locator('.availability-badge').nth(1))).toEqual(look.public);
  expect(await fits()).toBe(true); // de tabel schuift binnen haar eigen vak
});
