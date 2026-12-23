import { test, expect } from '@playwright/test';
import { createTracker } from '../../helpers/org-api.js';
import { fillStep, holdUploads, ownCards, uploadDialog, uploadSteps, videoFixture } from '../../helpers/video-upload.js';
import { newOrganisation, refuseUploads } from './helpers.js';

// Spec 023, US2: de voortgang blijft lang genoeg staan en zegt wat er misging.

const t = createTracker();
test.afterEach(() => t.cleanup());

const MESSAGE = 'Dit bestand is beschadigd of geen geldige video.';
const choose = (page, ...names) => page.locator('[data-test="file-input"]').setInputFiles(names.map(videoFixture));

test('de voortgang sluit 5 seconden na de laatste gelukte upload, niet eerder', async ({ browser }) => {
  test.setTimeout(90_000);
  const { page } = await newOrganisation(t, browser, 'vijf');
  await page.goto('/videos');
  const panel = page.locator('[data-test="panel"]');
  await choose(page, 'valid-512x256.mp4', 'valid-silent-1024x512.mp4');
  await uploadSteps(page, [{}, {}]);
  await expect(panel.getByText('Toegevoegd aan de bibliotheek')).toHaveCount(2, { timeout: 30_000 });
  const done = Date.now();
  await page.waitForTimeout(4_000);
  await expect(panel).toBeVisible();
  await expect(panel).toBeHidden({ timeout: 5_000 });
  expect(Date.now() - done).toBeGreaterThan(4_500);
  // De geschiedenis blijft (spec 026).
  await expect(page.locator('[data-test="circle"]')).toHaveAccessibleName('Uploads tonen');
  await page.locator('[data-test="circle"]').click();
  await expect(panel.getByText('Toegevoegd aan de bibliotheek')).toHaveCount(2);
});

test('een geweigerde upload blijft staan met de reden, zonder losse melding, en opent de voortgang weer', async ({ browser }) => {
  const { page } = await newOrganisation(t, browser, 'fout');
  await page.goto('/videos');
  const panel = page.locator('[data-test="panel"]');

  // Eerst vasthouden, zodat de gebruiker de voortgang kan sluiten vóór de mislukking.
  let refuse;
  const gate = new Promise((resolve) => (refuse = resolve));
  await page.route('**/api/organisation/video-uploads**', async (route) => {
    await gate;
    await route.fulfill({ status: 422, contentType: 'application/json', body: JSON.stringify({ error: { code: 'video_unreadable', message: MESSAGE } }) });
  });
  await choose(page, 'valid-512x256.mp4');
  await uploadSteps(page, [{ name: 'Kapot' }]);
  await panel.getByRole('button', { name: 'Sluiten', exact: true }).click();
  await expect(panel).toBeHidden();
  refuse();

  await expect(panel).toBeVisible();
  await expect(panel).toContainText('Kapot');
  await expect(panel).toContainText(MESSAGE);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.waitForTimeout(6_000);
  await expect(panel).toBeVisible();
});

test('een mislukking tijdens stap 2 laat het venster en de tekst staan', async ({ browser }) => {
  const { page } = await newOrganisation(t, browser, 'stap2');
  await page.goto('/videos');
  await refuseUploads(page, MESSAGE);
  await choose(page, 'valid-512x256.mp4', 'valid-silent-1024x512.mp4');
  const dialog = uploadDialog(page);
  await dialog.locator('[data-test="upload-start"]').click();
  await expect(dialog.locator('[data-test="step"]')).toHaveText('2 van 2');
  await fillStep(page, { name: 'Mijn naam', description: 'Mijn beschrijving' });
  await expect(page.locator('[data-test="panel"]')).toContainText(MESSAGE);
  await expect(dialog.locator('[data-test="step"]')).toHaveText('2 van 2');
  await expect(dialog.locator('[data-test="entry-name"]')).toHaveValue('Mijn naam');
  await expect(dialog.locator('[data-test="description"]')).toHaveValue('Mijn beschrijving');
  // Playwright weigert de klik als de voortgang over het venster ligt.
  for (const name of ['upload-start', 'remove-entry']) await dialog.locator(`[data-test="${name}"]`).click({ trial: true });
});

test('sluiten stopt geen upload', async ({ browser }) => {
  const { page } = await newOrganisation(t, browser, 'sluiten');
  await page.goto('/videos');
  const release = await holdUploads(page);
  await choose(page, 'valid-512x256.mp4');
  await uploadSteps(page, [{}]);
  await page.locator('[data-test="close-panel"]').click();
  await expect(page.locator('[data-test="circle"]')).toBeFocused();
  release();
  await expect(ownCards(page)).toHaveCount(1, { timeout: 30_000 });
});
