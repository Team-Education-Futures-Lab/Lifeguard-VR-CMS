// Spec 019, US2: rondkijken in een 360°-video (quickstart 4 en 5). Chromium tekent WebGL met SwiftShader.
import { expect, test } from '@playwright/test';
import { createTracker } from '../../helpers/org-api.js';
import { uniqueName } from '../../helpers/admin.js';
import { canvasSnapshot, expectPlaying, libraryCard, openPlayer, organisationWithVideos } from './helpers.js';

const t = createTracker();
test.afterEach(() => t.cleanup());

/** Sleept over de rondkijkweergave, `dx` pixels horizontaal, vanuit het midden. */
async function drag(page, dx, dy = 0) {
  const box = await page.locator('[data-test="player-panorama"]').boundingBox();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx / 2, y + dy / 2, { steps: 5 });
  await page.mouse.move(x + dx, y + dy, { steps: 5 });
  await page.mouse.up();
}

const toggleLabel = (page) => page.locator('[data-test="player-toggle"]').getAttribute('aria-label');

// WebGL in headless Chromium via SwiftShader.
test.use({ launchOptions: { args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] } });

test.describe('met WebGL', () => {
  test('slepen, pijltjes, wiel en "Vooruit kijken" veranderen de kijkrichting; klikken pauzeert, slepen niet', async ({ browser }) => {
    const name = uniqueName('Strand overzicht');
    const { page } = await organisationWithVideos(t, browser, '360', [{ file: 'valid-512x256.mp4', name, visibility: 'private' }]);
    const dialog = await openPlayer(libraryCard(page, name));
    await expect(dialog.locator('[data-test="player-panorama"]')).toBeVisible();
    await expect(dialog.locator('[data-test="player-flat-fallback"]')).toHaveCount(0);
    await expectPlaying(page);

    // Gepauzeerd op één frame vergelijken.
    await dialog.locator('[data-test="player-toggle"]').click();
    await expect(dialog.locator('[data-test="player-toggle"]')).toHaveAttribute('aria-label', 'Afspelen');
    await page.waitForTimeout(300);
    const start = await canvasSnapshot(page);

    await drag(page, -200);
    const dragged = await canvasSnapshot(page);
    expect(dragged).not.toBe(start);
    expect(await toggleLabel(page)).toBe('Afspelen');

    await dialog.locator('[data-test="player-reset-view"]').click();
    expect(await canvasSnapshot(page)).toBe(start);

    await page.locator('[data-test="player-panorama"]').focus();
    await page.keyboard.press('ArrowRight');
    expect(await canvasSnapshot(page)).not.toBe(start);
    await dialog.locator('[data-test="player-reset-view"]').click();

    const box = await page.locator('[data-test="player-panorama"]').boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.wheel(0, -100);
    expect(await canvasSnapshot(page)).not.toBe(start);
    await dialog.locator('[data-test="player-zoom-out"]').click();
    expect(await canvasSnapshot(page)).toBe(start);

    // Een klik zonder slepen speelt af; slepen tijdens het spelen pauzeert niet.
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(dialog.locator('[data-test="player-toggle"]')).toHaveAttribute('aria-label', 'Pauzeren');
    await drag(page, 150);
    expect(await toggleLabel(page)).toBe('Pauzeren');
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(dialog.locator('[data-test="player-toggle"]')).toHaveAttribute('aria-label', 'Afspelen');

    // In volledig scherm werkt slepen ook.
    await dialog.locator('[data-test="player-fullscreen"]').click();
    await expect(dialog.locator('[data-test="player-fullscreen"]')).toHaveAttribute('aria-label', 'Volledig scherm sluiten');
    await page.waitForTimeout(300);
    const full = await canvasSnapshot(page);
    await drag(page, -200);
    expect(await canvasSnapshot(page)).not.toBe(full);
  });
});
