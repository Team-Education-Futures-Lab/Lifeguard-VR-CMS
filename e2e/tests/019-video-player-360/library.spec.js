// Spec 019, US1: een platte video afspelen in de videobibliotheek (quickstart 1–3, 11, 12).
import { expect, test } from '@playwright/test';
import { createTracker } from '../../helpers/org-api.js';
import { uniqueName } from '../../helpers/admin.js';
import {
  collectCspErrors,
  collectFileRequests,
  expectPlaying,
  libraryCard,
  openPlayer,
  organisationWithVideos,
  player,
} from './helpers.js';

const t = createTracker();
test.afterEach(() => t.cleanup());

test('een platte video speelt vanaf de kaart, met de volledige bediening, en sluiten stopt alles', async ({ browser }) => {
  const name = uniqueName('Redding bij de pier');
  const { page } = await organisationWithVideos(t, browser, 'lib', [{ file: 'not-360-640x360.mp4', name, visibility: 'private' }]);
  const requests = collectFileRequests(page);
  const cspErrors = collectCspErrors(page);

  // (e) zoekterm en scrollpositie die na sluiten nog zo moeten staan
  await page.locator('[data-test="search"]').fill(name.slice(0, 12));
  await page.evaluate(() => window.scrollTo(0, 0));

  // (a) afspelen vanaf de kaart, via nginx met Range
  const dialog = await openPlayer(libraryCard(page, name));
  await expectPlaying(page);
  expect(requests.length).toBeGreaterThan(0);
  expect(requests.every((r) => [200, 206].includes(r.status))).toBe(true);
  expect(requests.some((r) => r.status === 206)).toBe(true);

  // (c) teksten van de inforegel en de bediening (contracts/ui.md)
  await expect(dialog).toHaveAttribute('aria-label', name);
  await expect(dialog.locator('[data-test="player-name"]')).toHaveText(name);
  await expect(dialog.locator('[data-test="player-info"] [data-test="video-mode"]')).toHaveText('Plat');
  await expect(dialog.locator('[data-test="player-origin"]')).toHaveText('Eigen');
  await expect(dialog.locator('[data-test="player-close"]')).toHaveAttribute('aria-label', 'Sluiten');
  await expect(dialog.locator('[data-test="player-toggle"]')).toHaveAttribute('aria-label', 'Pauzeren');
  await expect(dialog.locator('[data-test="player-seek"]')).toHaveAttribute('aria-label', 'Tijd in de video');
  await expect(dialog.locator('[data-test="player-mute"]')).toHaveAttribute('aria-label', 'Geluid uit');
  await expect(dialog.locator('[data-test="player-volume"]')).toHaveAttribute('aria-label', 'Volume');
  await expect(dialog.locator('[data-test="player-fullscreen"]')).toHaveAttribute('aria-label', 'Volledig scherm');
  await expect(dialog.locator('[data-test="player-time"]')).toHaveText(/^\d:\d\d \/ 0:02$/);
  await expect(dialog.locator('[data-test="player-reset-view"]')).toHaveCount(0);

  // pauzeren, dan (b) halverwege spoelen
  await dialog.locator('[data-test="player-toggle"]').click();
  await expect(dialog.locator('[data-test="player-toggle"]')).toHaveAttribute('aria-label', 'Afspelen');
  const seek = dialog.locator('[data-test="player-seek"]');
  const box = await seek.boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  const time = await page.locator('[data-test="video-player"] video').evaluate((v) => v.currentTime);
  expect(time).toBeGreaterThan(0.5);
  expect(time).toBeLessThan(1.6);
  // ← op de tijdbalk gaat 5 s terug, niet verder dan het begin
  await seek.focus();
  await page.keyboard.press('ArrowLeft');
  expect(await page.locator('[data-test="video-player"] video').evaluate((v) => v.currentTime)).toBe(0);

  // geluid uit en weer aan
  await dialog.locator('[data-test="player-mute"]').click();
  await expect(dialog.locator('[data-test="player-mute"]')).toHaveAttribute('aria-label', 'Geluid aan');
  await dialog.locator('[data-test="player-mute"]').click();

  // volledig scherm aan en uit
  await dialog.locator('[data-test="player-fullscreen"]').click();
  await expect(dialog.locator('[data-test="player-fullscreen"]')).toHaveAttribute('aria-label', 'Volledig scherm sluiten');
  await dialog.locator('[data-test="player-fullscreen"]').click();
  await expect(dialog.locator('[data-test="player-fullscreen"]')).toHaveAttribute('aria-label', 'Volledig scherm');

  // sluiten; (g) daarna geen verzoeken meer
  await dialog.locator('[data-test="player-close"]').click();
  await expect(player(page)).toHaveCount(0);
  const after = requests.length;
  await page.waitForTimeout(2000);
  expect(requests.length).toBe(after);

  // (e) de bibliotheek is onveranderd
  await expect(page.locator('[data-test="search"]')).toHaveValue(name.slice(0, 12));
  await expect(libraryCard(page, name)).toBeVisible();
  // (h) geen CSP-melding
  expect(cspErrors).toEqual([]);
});

test('alleen met het toetsenbord: openen, door de knoppen tabben met zichtbare focus, Escape (SC-005)', async ({ browser }) => {
  const name = uniqueName('Toetsenbord');
  const { page } = await organisationWithVideos(t, browser, 'keys', [{ file: 'not-360-640x360.mp4', name, visibility: 'private' }]);
  const playButton = libraryCard(page, name).locator('[data-test="play-video"]');
  await playButton.focus();
  await page.keyboard.press('Enter');
  await expect(player(page)).toBeVisible();
  await expect(page.locator('[data-test="player-toggle"]')).toBeFocused();

  // Tab door alle knoppen; de focus blijft in de speler en is altijd zichtbaar (FR-012).
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press('Tab');
    const focus = await page.evaluate(() => {
      const el = document.activeElement;
      const style = getComputedStyle(el);
      return {
        inside: Boolean(el.closest('[data-test="video-player"]')),
        visible: el.matches(':focus-visible') && (style.outlineStyle !== 'none' || style.boxShadow !== 'none'),
      };
    });
    expect(focus.inside).toBe(true);
    expect(focus.visible).toBe(true);
  }

  await page.keyboard.press('Escape');
  await expect(player(page)).toHaveCount(0);
  await expect(playButton).toBeFocused();
});

test('de naam opent nog het venster; in het venster speelt de video en sluit Escape alleen de speler (FR-001)', async ({ browser }) => {
  const name = uniqueName('Venster');
  const { page } = await organisationWithVideos(t, browser, 'win', [{ file: 'not-360-640x360.mp4', name, visibility: 'private' }]);
  await libraryCard(page, name).locator('button.open').click();
  const window = page.getByRole('dialog', { name });
  await expect(window.locator('[data-test="view"]')).toBeVisible();
  await expect(player(page)).toHaveCount(0);

  await openPlayer(window);
  await expectPlaying(page);
  await page.keyboard.press('Escape');
  await expect(player(page)).toHaveCount(0);
  await expect(window.locator('[data-test="view"]')).toBeVisible();
});
