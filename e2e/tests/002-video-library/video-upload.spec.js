import { test, expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { createTracker, BASE } from '../../helpers/org-api.js';
import { videoFixture, holdUploads, ownCards, uploadSteps } from '../../helpers/video-upload.js';

// Scenario 1, 2, 15, 16 t/m 19: uploaden, voortgang en het knopje rechtsonder. Eigen organisatie per test.
// Tests met test.fixme worden overgeslagen en zijn nog niet geschreven. Haal ".fixme" weg zodra je
// ze invult. Bron: docs/e2e-plan-spec-002.md.

const t = createTracker();
test.afterEach(() => t.cleanup());

test('scenario 1: een lege bibliotheek toont de lege-tekst en het sleepvlak (spec 023)', async ({ browser }) => {
  const org = await t.organisation({ name: uniqueName('E2E-SC1') });
  const page = await t.pageAs(browser, org.loginCode);

  await page.goto('/videos');

  await expect(page.getByText("Er staan nog geen video's in de bibliotheek")).toBeVisible();
  const zone = page.locator('[data-test="drop-zone"]');
  await expect(zone).toContainText("Sleep video's hierheen");
  await expect(zone).toContainText("Je kunt meerdere video's tegelijk toevoegen.");
  await expect(page.getByRole('main').getByRole('button', { name: 'Bestanden kiezen' })).toHaveCount(1);
});

test('scenario 2: een geldige video wordt geupload en staat in de bibliotheek', async ({ browser }) => {
  // A. videoFixture('valid-512x256.mp4') kiezen en uploaden.
  const org = await t.organisation({ name: uniqueName('E2E-SC2') });
  const page = await t.pageAs(browser, org.loginCode);


  await page.goto('/videos');

  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('main').getByRole('button', { name: 'Bestanden kiezen' }).click(),
  ]);
  await chooser.setFiles(videoFixture('valid-512x256.mp4'));
  await page.getByRole('button', { name: 'Uploaden' }).click();


  await expect(page.getByRole('main').getByText('valid-512x256')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText('00:00:02')).toBeVisible();
  await expect(page.getByText('Geüpload op')).toHaveCount(0); // sinds spec 023
  await expect(page.getByText('Eigen', { exact: true })).toBeVisible();

  // "Toegevoegd aan de bibliotheek"; daarna naam, duur, grootte en miniatuur in de lijst.
});

test('scenario 15: drie bestanden tegelijk: eén bezig, twee wachten', async ({ browser }) => {
  // A. Drie bestanden kiezen. Eén bezig, twee "Wacht...".
  const org = await t.organisation({ name: uniqueName('E2E-SC15') });
  const page = await t.pageAs(browser, org.loginCode);


  await page.goto('/videos');

  const release = await holdUploads(page);


  await page.locator('[data-test="file-input"]').setInputFiles([
    videoFixture('valid-512x256.mp4'),
    videoFixture('valid-max-5760x2880.mp4'),
    videoFixture('valid-opus-audio-512x256.mp4'),
  ]);
  await uploadSteps(page, [{}, {}, {}]);

  // Eén bezig, twee wachtend. De voortgang opent vanzelf; na het sluiten staan de aantallen op het knopje.
  const panel = page.locator('[data-test="panel"]');
  await expect(panel.getByText('Wacht…')).toHaveCount(2);
  await panel.getByRole('button', { name: 'Sluiten' }).click();
  await expect(page.locator('[data-test="circle"]')).toHaveAccessibleName('Uploads tonen (Uploaden: 1 bezig, 2 wachtend)');

  // Laat de uploads los: ze starten na elkaar en komen alle drie in de bibliotheek.
  release();
  await expect(page.getByRole('main').getByText('valid-512x256', { exact: true })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole('main').getByText('valid-opus-audio-512x256', { exact: true })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole('main').getByText('valid-max-5760x2880', { exact: true })).toBeVisible({ timeout: 30_000 });
});

test('scenario 16: het knopje rechtsonder staat op "Videos" ook zonder uploads', async ({ browser }) => {
  // A. Op /videos aanwezig; een klik opent het venster met uploads, niet de bestandskiezer (spec 026). Op /settings/style niet.
  const org = await t.organisation({ name: uniqueName('E2E-SC16') });
  const page = await t.pageAs(browser, org.loginCode);

  await page.goto('/videos');

  const circle = page.locator('[data-test="circle"]');
  await expect(circle).toBeVisible();

  let chooser = false;
  page.on('filechooser', () => (chooser = true));
  await circle.click();
  await expect(page.locator('[data-test="uploads-empty"]')).toHaveText('Nog geen uploads. Wat je in dit tabblad uploadt, zie je hier terug.');
  await circle.click();
  await expect(page.locator('[data-test="panel"]')).toHaveCount(0);
  expect(chooser).toBe(false);
  await page.getByRole('link', { name: 'Huisstijl' }).click();
  await expect(circle).toHaveCount(0);

});

test('scenario 16b: de voortgang opent bij het toevoegen; na sluiten loopt de upload door', async ({ browser }) => {
  // Sinds spec 023 (FR-015, FR-016). De 5 seconden en het openblijven bij een fout staan in 023-video-library-cards.
  const org = await t.organisation({ name: uniqueName('E2E-SC16-B') });
  const page = await t.pageAs(browser, org.loginCode);
  const circle = page.locator('[data-test="circle"]');
  const panel = page.locator('[data-test="panel"]');

  await page.goto('/videos');
  const release = await holdUploads(page);
  await page.locator('[data-test="file-input"]').setInputFiles([videoFixture('valid-512x256.mp4')]);
  await uploadSteps(page, [{}]);

  await expect(panel).toBeVisible();
  await circle.click();
  await expect(panel).toBeHidden();
  await expect(circle).toHaveAccessibleName(/1 bezig, 0 wachtend/);
  release();
  await expect(ownCards(page)).toHaveCount(1, { timeout: 30_000 });
});

test('scenario 16c: een verbroken verbinding staat in de voortgang, en die blijft open', async ({ browser }) => {
  const org = await t.organisation({ name: uniqueName('E2E-SC16-C') });
  const page = await t.pageAs(browser, org.loginCode);
  const panel = page.locator('[data-test="panel"]');

  await page.goto('/videos');
  await page.route('**/api/organisation/video-uploads**', (route) => route.abort());
  await page.locator('[data-test="file-input"]').setInputFiles([videoFixture('valid-512x256.mp4')]);
  await uploadSteps(page, [{}]);

  await expect(panel).toContainText('Verbinding verbroken', { timeout: 30_000 });
  await page.waitForTimeout(6_000); // langer dan de 5 seconden na een gelukte upload
  await expect(panel).toBeVisible();
});

test('scenario 16d: op "Huisstijl" loopt de upload door met de voortgang erbij', async ({ browser }) => {
  const org = await t.organisation({ name: uniqueName('E2E-SC16-D') });
  const page = await t.pageAs(browser, org.loginCode);
  const circle = page.locator('[data-test="circle"]');
  const panel = page.locator('[data-test="panel"]');

  await page.goto('/videos');
  const release = await holdUploads(page);
  await page.locator('[data-test="file-input"]').setInputFiles([videoFixture('valid-512x256.mp4')]);
  await uploadSteps(page, [{}]);

  await page.getByRole('link', { name: 'Huisstijl' }).click();
  await expect(panel).toContainText('valid-512x256');

  // Na de laatste gelukte upload sluit de voortgang, en dan verdwijnt het knopje hier.
  release();
  await expect(panel).toContainText('Toegevoegd aan de bibliotheek', { timeout: 30_000 });
  await expect(panel).toBeHidden({ timeout: 10_000 });
  await expect(circle).toHaveCount(0);
});

test('scenario 17: het tabblad sluiten tijdens een upload geeft een waarschuwing', async ({ browser }) => {
  // A. page.on('dialog', ...) en page.close({ runBeforeUnload: true }).
  const org = await t.organisation({ name: uniqueName('E2E-SC17') });
  const page = await t.pageAs(browser, org.loginCode);

  const circle = page.locator('[data-test="circle"]');



  await page.goto('/videos');
  const release = await holdUploads(page);

  await page.locator('[data-test="file-input"]').setInputFiles([videoFixture('valid-512x256.mp4')]);
  await page.getByRole('button', { name: 'Uploaden' }).click();

  let dialogType;
page.on('dialog', async (dialog) => {
  dialogType = dialog.type();
  await dialog.dismiss(); // "Blijven" kiezen
});

await page.close({ runBeforeUnload: true });

await expect.poll(() => dialogType).toBe('beforeunload');
expect(page.isClosed()).toBe(false);          // tabblad is niet dicht gegaan
await expect(circle).toHaveAccessibleName('Uploads verbergen'); // upload loopt door
release();
});

test('scenario 18: uitloggen tijdens een upload vraagt bevestiging', async ({  browser }) => {
  //  Bevestigingsvraag; na "Uitloggen" is de upload onderbroken en later hervatbaar (halve-upload-helper).
   const org = await t.organisation({ name: uniqueName('E2E-SC18') });
  const page = await t.pageAs(browser, org.loginCode);
  const circle = page.locator('[data-test="circle"]');
  const dialog = page.getByRole('alertdialog');


  await page.goto('/videos');
  await holdUploads(page);

  await page.locator('[data-test="file-input"]').setInputFiles([videoFixture('valid-512x256.mp4')]);
  await page.getByRole('button', { name: 'Uploaden' }).click();
  await expect(circle).toHaveAccessibleName('Uploads verbergen');

  // eerst annuleren: je blijft ingelogd en de upload loopt door
  await page.getByRole('button', { name: 'Uitloggen' }).click();
  await expect(dialog).toContainText('Er loopt nog een upload');
  await dialog.getByRole('button', { name: 'Annuleren' }).click();
  await expect(dialog).toBeHidden();
  await expect(circle).toHaveAccessibleName('Uploads verbergen');

  // dan bevestigen: upload onderbroken, uitgelogd
  await page.getByRole('button', { name: 'Uitloggen' }).click();
  await dialog.getByRole('button', { name: 'Uitloggen' }).click();
  await expect(page.getByRole('button', { name: 'Inloggen' })).toBeVisible();
  await expect(circle).toHaveCount(0);
});



test('scenario 19: een lopende upload annuleren', async ({  browser }) => {
  // A+H. Automatiseren: de regel verdwijnt uit het scherm.
     const org = await t.organisation({ name: uniqueName('E2E-SC19') });
  const page = await t.pageAs(browser, org.loginCode);
  const circle = page.locator('[data-test="circle"]');


  await page.goto('/videos');
  await holdUploads(page);

  await page.locator('[data-test="file-input"]').setInputFiles([videoFixture('valid-512x256.mp4')]);
  await page.getByRole('button', { name: 'Uploaden' }).click();
  await expect(circle).toHaveAccessibleName('Uploads verbergen');

  await page.locator('[data-test="panel"]').getByRole('button', { name: 'Annuleren: valid-512x256' }).click();

await expect(circle).toHaveAccessibleName('Uploads tonen');     // geen uploads meer
  await expect(page.locator('[data-test="panel"]')).toBeHidden();  



});
