import { test, expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { createTracker } from '../../helpers/org-api.js';
import { card, expectAvailability, fillStep, uploadDialog, uploadVideos, videoFixture } from '../../helpers/video-upload.js';

// Scenario 1, 2 en 3: het uploadvenster met beschikbaarheid. Scenario 1 en 3 mogen in één test.
// Bron: docs/e2e plans/e2e-plan-spec-003.md.

const t = createTracker();
test.afterEach(() => t.cleanup());

test('scenario 1: het uploadvenster begint op "Privé" en heeft de velden bij de video', async ({ page }) => {
  // Eigen organisatie. /videos, bestand kiezen: Beschrijving en het keuzemenu Beschikbaarheid staan bij de video.
  await page.goto('/videos');
  await page.locator('[data-test="file-input"]').setInputFiles([videoFixture('valid-512x256.mp4')]);
  const dialog = uploadDialog(page);
  await expect(dialog.locator('[data-test="description"]')).toBeVisible();
  await expect(dialog.locator('[data-test="availability-button"]')).toHaveText('Privé');
  await expect(dialog.getByRole('radio')).toHaveCount(0);
});

test('scenario 2: drie video\'s met drie beschikbaarheden uploaden', async ({ browser }) => {
  // Drie bestanden, een stap per video: Publiek (met beschrijving), Selectief voor B en Privé. Alle drie staan
  // met de pil "Eigen" en het icoon van hun beschikbaarheid in de lijst van A.
  test.setTimeout(90_000);
  const nameAll = 'SC2-003 publiek';
  const nameSelective = 'SC2-003 selectief';
  const namePrivate = 'SC2-003 eigen';
  const orgA = await t.organisation({ name: uniqueName('E2E-003-SC2-A') });
  const nameB = uniqueName('E2E-SC2-B');
  await t.organisation({ name: nameB });
  const page = await t.pageAs(browser, orgA.loginCode);
  await page.goto('/videos');

  await uploadVideos(page, [
    { file: 'valid-512x256.mp4', name: nameAll, description: 'Beschrijving van de publieke video', visibility: 'public' },
    { file: 'valid-max-5760x2880.mp4', name: nameSelective, visibility: 'selective', organisation: nameB },
    { file: 'valid-opus-audio-512x256.mp4', name: namePrivate },
  ]);

  for (const name of [nameAll, nameSelective, namePrivate]) await expect(card(page, name).locator('[data-test="owner"]')).toHaveText('Eigen');
  await expectAvailability(page, nameAll, 'Publiek');
  await expectAvailability(page, nameSelective, 'Selectief');
  await expectAvailability(page, namePrivate, 'Privé');
  await expect(card(page, nameAll).locator('[data-test="description"]')).toHaveText('Beschrijving van de publieke video');

  // De gekozen organisatie is echt bewaard.
  const { videos } = await (await page.request.get('/api/organisation/videos')).json();
  const video = await (await page.request.get(`/api/organisation/videos/${videos.find((v) => v.name === nameSelective).id}`)).json();
  expect(video.accessOrganisations.map((o) => o.name)).toEqual([nameB]);
});

test('scenario 3: "Selectief" zonder organisatie geeft een melding en zet Uploaden uit', async ({ browser }) => {
  const orgA = await t.organisation({ name: uniqueName('E2E-003-SC3-A') });
  const nameB = uniqueName('E2E-003-SC3-B');
  await t.organisation({ name: nameB });
  const page = await t.pageAs(browser, orgA.loginCode);
  await page.goto('/videos');
  await page.locator('[data-test="file-input"]').setInputFiles([videoFixture('valid-512x256.mp4')]);
  const dialog = uploadDialog(page);

  await fillStep(page, { visibility: 'selective' });
  await expect(dialog.locator('[data-test="no-organisation"]')).toContainText('Kies minstens één organisatie');
  await expect(dialog.getByRole('button', { name: 'Uploaden' })).toBeDisabled();

  await fillStep(page, { organisation: nameB });
  await expect(dialog.locator('[data-test="no-organisation"]')).toHaveCount(0);
  await expect(dialog.getByRole('button', { name: 'Uploaden' })).toBeEnabled();
});
