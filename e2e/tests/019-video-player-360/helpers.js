// Hulpfuncties voor de tests van spec 019 (video's afspelen in het CMS, met rondkijken in 360°).
import { expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { openLibraryAs, uploadVideos } from '../../helpers/video-upload.js';

export const player = (page) => page.locator('[data-test="video-player"]');

/** Klikt op de afspeelknop binnen `locator` en wacht tot de speler er staat. Geeft de speler terug. */
export async function openPlayer(locator) {
  await locator.locator('[data-test="play-video"]').first().click();
  const dialog = player(locator.page());
  await expect(dialog).toBeVisible();
  return dialog;
}

/**
 * Wacht tot de video in de speler echt speelt: currentTime loopt op. De testvideo's duren 2 seconden; de test
 * zet `loop` aan, zodat de video niet stopt terwijl de test nog knoppen bekijkt.
 */
export async function expectPlaying(page) {
  await page.locator('[data-test="video-player"] video').evaluate((video) => {
    video.loop = true;
  });
  await page.waitForFunction(
    () => {
      const video = document.querySelector('[data-test="video-player"] video');
      return video && video.currentTime > 0.2 && video.readyState >= 2;
    },
    null,
    { timeout: 15_000 },
  );
}

/** De pixels van de rondkijkweergave als data-URL, om vóór en na slepen te vergelijken. */
export function canvasSnapshot(page) {
  return page.locator('[data-test="player-panorama"]').evaluate((canvas) => canvas.toDataURL());
}

/**
 * Verzamelt de verzoeken naar adressen die op /file eindigen, met status en Range-header. Geeft een lijst die
 * meegroeit; `requests.length` na een tijd wachten zegt of er nog verzoeken kwamen.
 */
export function collectFileRequests(page) {
  const requests = [];
  page.on('response', (response) => {
    const url = new URL(response.url());
    if (!url.pathname.endsWith('/file')) return;
    requests.push({ url: url.pathname, status: response.status(), range: response.request().headers().range ?? null });
  });
  return requests;
}

/** Fouten in de console over de Content-Security-Policy. */
export function collectCspErrors(page) {
  const errors = [];
  page.on('console', (message) => {
    if (/Content Security Policy|Content-Security-Policy/i.test(message.text())) errors.push(message.text());
  });
  return errors;
}

/** Een nieuwe organisatie met de gegeven video's, ingelogd op /videos. Geeft { org, api, page, videos }. */
export async function organisationWithVideos(t, browser, tag, uploads) {
  const org = await t.organisation({ name: uniqueName(`E2E-019-${tag}`) });
  const api = await t.login(org.loginCode);
  const page = await openLibraryAs(t, browser, org);
  await uploadVideos(page, uploads);
  const { videos } = await (await api.get('/api/organisation/videos')).json();
  return { org, api, page, videos };
}

export const libraryCard = (page, name) => page.locator('[data-test="video"]').filter({ hasText: name });
