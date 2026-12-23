import { test, expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { createTracker } from '../../helpers/org-api.js';
import { videoFixture, uploadSteps } from '../../helpers/video-upload.js';

// Scenario 3 t/m 9: bestanden die de bibliotheek moet weigeren of accepteren. Elke test: eigen organisatie, eigen browsercontext, inloggen via het scherm.
// Bron: docs/e2e-plan-spec-002.md.

const t = createTracker();
test.afterEach(() => t.cleanup());

test('scenario 3: clip.mov wordt geweigerd', async ({ browser }) => {
  // Sinds spec 023 opent een ander bestandstype geen venster: de uitleg staat bij het sleepvlak.
  const org = await t.organisation({ name: uniqueName('E2E-SC3') });
  const page = await t.pageAs(browser, org.loginCode);

  await page.goto('/videos');

  const sent = [];
  page.on('request', (request) => {
    if (request.url().includes('video-uploads')) sent.push(request.url());
  });

  await page.locator('[data-test="file-input"]').setInputFiles([videoFixture('clip.mov')]);

  const refusals = page.locator('[data-test="drop-zone"]').getByRole('alert');
  await expect(refusals).toContainText('clip.mov');
  await expect(refusals).toContainText('Dit bestandstype kan niet worden gebruikt');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(sent).toHaveLength(0);
});

test('scenario 4: een H.265-video wordt geweigerd', async ({ browser }) => {
  // A. videoFixture('h265-512x256.mp4'). Melding over H.264, "Uploaden" uit, niets verstuurd.
  const org = await t.organisation({ name: uniqueName('E2E-SC4') });
  const page = await t.pageAs(browser, org.loginCode);
  const dialog = page.getByRole('dialog');

  await page.goto('/videos');

  const sent = [];
  page.on('request', (request) => {
    if (request.url().includes('video-uploads')) sent.push(request.url());
  });

  await page.locator('[data-test="file-input"]').setInputFiles([videoFixture('h265-512x256.mp4')]);

  await expect(dialog.getByRole('alert')).toContainText(/H\.264/);
  await expect(dialog.getByRole('button', { name: 'Uploaden' })).toBeDisabled();
  expect(sent).toHaveLength(0);
});

test('scenario 5: een MOV met .mp4-naam wordt geweigerd', async ({ browser }) => {
  // A. videoFixture('quicktime-512x256.mp4'). Dezelfde melding als scenario 3.
  const org = await t.organisation({ name: uniqueName('E2E-SC5') });
  const page = await t.pageAs(browser, org.loginCode);
  const dialog = page.getByRole('dialog');

  await page.goto('/videos');

  await page.locator('[data-test="file-input"]').setInputFiles([videoFixture('quicktime-512x256.mp4')]);

  await expect(dialog.getByRole('alert')).toContainText('Dit bestandstype kan niet worden gebruikt');
  await expect(dialog.getByRole('button', { name: 'Uploaden' })).toBeDisabled();
});

test("scenario 6: video's die niet twee keer zo breed als hoog zijn, worden platte video's (spec 012)", async ({ browser }) => {
  // Sinds spec 012 (FR-001) worden deze bestanden niet meer geweigerd: het venster toont "Platte video"
  // en "Uploaden" staat aan. De melding "Dit is geen 360°-video" bestaat niet meer.
  const org = await t.organisation({ name: uniqueName('E2E-SC6') });
  const page = await t.pageAs(browser, org.loginCode);
  const dialog = page.getByRole('dialog');

  await page.goto('/videos');

  await page.locator('[data-test="file-input"]').setInputFiles([
    videoFixture('not-360-640x360.mp4'),
    videoFixture('square-1024x1024.mp4'),
  ]);

  for (const step of ['1 van 2', '']) {
    if (step) await expect(dialog.locator('[data-test="step"]')).toHaveText(step);
    else await expect(dialog.locator('[data-test="step"]')).toHaveCount(0); // de laatste die over is
    await expect(dialog.locator('[data-test="video-mode-info"]')).toContainText('Platte video');
    await expect(dialog.getByRole('alert')).toHaveCount(0);
    await expect(dialog.getByRole('button', { name: 'Uploaden' })).toBeEnabled();
    if (step) await dialog.locator('[data-test="remove-entry"]').click();
  }
  await expect(dialog.getByText('Dit is geen 360°-video')).toHaveCount(0);
  await expect(dialog.getByRole('button', { name: 'Uploaden' })).toBeEnabled();
});

test('scenario 7: te hoge resolutie wordt geweigerd, de maximale resolutie niet', async ({ browser }) => {
  // A. too-large-6144x3072.mp4: melding, "Uploaden" uit.
  // Daarna valid-max-5760x2880.mp4: geen fout, upload wordt geaccepteerd.
  const org = await t.organisation({ name: uniqueName('E2E-SC7') });
  const page = await t.pageAs(browser, org.loginCode);
  const dialog = page.getByRole('dialog');
  const uploadButton = dialog.getByRole('button', { name: 'Uploaden' });

  await page.goto('/videos');

  await page.locator('[data-test="file-input"]').setInputFiles([videoFixture('too-large-6144x3072.mp4')]);

  await expect(dialog.getByRole('alert')).toContainText('te hoog voor de VR-bril');
  await expect(uploadButton).toBeDisabled();

  // Venster sluiten en de video op de maximale resolutie kiezen.
  await dialog.getByRole('button', { name: 'Annuleren' }).click();
  await expect(dialog).toBeHidden();

  await page.locator('[data-test="file-input"]').setInputFiles([videoFixture('valid-max-5760x2880.mp4')]);

  await expect(uploadButton).toBeEnabled();
  await expect(dialog.getByRole('alert')).toHaveCount(0);
  await uploadButton.click();

  await expect(page.getByRole('main').getByText('valid-max-5760x2880', { exact: true })).toBeVisible({ timeout: 30_000 });
});

test('scenario 8: Opus-audio en een stille video worden geaccepteerd', async ({ browser }) => {
  // A. valid-opus-audio-512x256.mp4 en valid-silent-1024x512.mp4 tegelijk. Beide zonder fout, na "Uploaden" beide in de bibliotheek.
  const org = await t.organisation({ name: uniqueName('E2E-SC8') });
  const page = await t.pageAs(browser, org.loginCode);
  const dialog = page.getByRole('dialog');
  const uploadButton = dialog.getByRole('button', { name: 'Uploaden' });

  await page.goto('/videos');

  await page.locator('[data-test="file-input"]').setInputFiles([
    videoFixture('valid-opus-audio-512x256.mp4'),
    videoFixture('valid-silent-1024x512.mp4'),
  ]);

  // "Uploaden" gaat per stap pas aan als het bestand gecontroleerd en goed is.
  await expect(uploadButton).toBeEnabled();
  await expect(dialog.getByRole('alert')).toHaveCount(0);
  await uploadSteps(page, [{}, {}]);

  await expect(page.getByRole('main').getByText('valid-opus-audio-512x256', { exact: true })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole('main').getByText('valid-silent-1024x512', { exact: true })).toBeVisible({ timeout: 30_000 });
});

test('scenario 9: alleen-audio en een corrupt bestand worden niet toegevoegd', async ({ browser }) => {
  // A. audio-only.mp4: melding in het venster.
  // corrupt.mp4: geen fout in het venster; na de upload staat de reden in de voortgang en niets in de bibliotheek.
  const org = await t.organisation({ name: uniqueName('E2E-SC9') });
  const page = await t.pageAs(browser, org.loginCode);
  const dialog = page.getByRole('dialog');
  const uploadButton = dialog.getByRole('button', { name: 'Uploaden' });

  await page.goto('/videos');

  await page.locator('[data-test="file-input"]').setInputFiles([videoFixture('audio-only.mp4')]);

  await expect(dialog.getByRole('alert')).toContainText('kan niet als video worden geopend');
  await expect(uploadButton).toBeDisabled();

  await dialog.getByRole('button', { name: 'Annuleren' }).click();
  await expect(dialog).toBeHidden();

  // corrupt.mp4 kan de browser niet beoordelen: geen fout in het venster, de server weigert hem pas na de upload.
  await page.locator('[data-test="file-input"]').setInputFiles([videoFixture('corrupt.mp4')]);

  await expect(uploadButton).toBeEnabled();
  await expect(dialog.getByRole('alert')).toHaveCount(0);
  await uploadButton.click();

  // De voortgang noemt de reden; er is geen los venster meer (spec 023 FR-018).
  const panel = page.locator('[data-test="panel"]');
  await expect(panel).toContainText('kan niet als video worden geopend', { timeout: 30_000 });
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await expect(page.getByText("Er staan nog geen video's in de bibliotheek")).toBeVisible();
});
