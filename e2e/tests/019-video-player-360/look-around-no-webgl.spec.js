// Spec 019, US2: zonder WebGL speelt een 360°-video plat, met een melding (quickstart 5, FR-017).
import { expect, test } from '@playwright/test';
import { createTracker } from '../../helpers/org-api.js';
import { uniqueName } from '../../helpers/admin.js';
import { expectPlaying, libraryCard, openPlayer, organisationWithVideos } from './helpers.js';

const t = createTracker();
test.afterEach(() => t.cleanup());

test.use({ launchOptions: { args: ['--disable-webgl', '--disable-3d-apis'] } });

test('speelt de 360°-video plat met de melding (FR-017)', async ({ browser }) => {
  const name = uniqueName('Zonder WebGL');
  const { page } = await organisationWithVideos(t, browser, 'nogl', [{ file: 'valid-512x256.mp4', name, visibility: 'private' }]);
  const dialog = await openPlayer(libraryCard(page, name));
  await expect(dialog.locator('[data-test="player-flat-fallback"]')).toHaveText(
    'Rondkijken werkt niet in deze browser. Je ziet de hele video plat.',
  );
  await expect(dialog.locator('[data-test="player-panorama"]')).toHaveCount(0);
  await expect(dialog.locator('[data-test="player-reset-view"]')).toHaveCount(0);
  await expectPlaying(page);
});
