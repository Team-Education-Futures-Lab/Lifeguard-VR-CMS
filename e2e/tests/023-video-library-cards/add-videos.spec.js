import { test, expect } from '@playwright/test';
import { createTracker } from '../../helpers/org-api.js';
import { expectAvailability, holdUploads, ownCards, uploadDialog, uploadSteps, uploadVideos, videoFixture } from '../../helpers/video-upload.js';
import { dragFiles, insideScreen, newOrganisation } from './helpers.js';

// Spec 023, US1: video's slepen of kiezen en ze stap voor stap toevoegen.

const t = createTracker();
test.afterEach(() => t.cleanup());

const VALID = ['valid-512x256.mp4', 'valid-silent-1024x512.mp4', 'square-1024x1024.mp4'];
const step = (page) => uploadDialog(page).locator('[data-test="step"]');

test('slepen: het vlak valt op, ernaast loslaten doet niets, erop loslaten opent het venster', async ({ browser }) => {
  test.setTimeout(90_000);
  const { page } = await newOrganisation(t, browser, 'slepen');
  await page.goto('/videos');
  const zone = page.locator('[data-test="drop-zone"]');
  await expect(zone).toHaveAttribute('data-state', 'idle');

  const beside = await dragFiles(page, page.getByRole('heading', { name: 'Videobibliotheek' }), VALID);
  await expect(zone).toHaveAttribute('data-state', 'dragging');
  await beside.drop();
  await expect(zone).toHaveAttribute('data-state', 'idle');
  await expect(page).toHaveURL(/\/videos$/);
  await expect(uploadDialog(page)).toHaveCount(0);

  const above = await dragFiles(page, zone, [...VALID, 'clip.mov']);
  await expect(zone).toHaveAttribute('data-state', 'over');
  await expect(zone).toContainText('Laat los om toe te voegen');
  await above.drop();
  await expect(step(page)).toHaveText('1 van 3');
  const refusals = uploadDialog(page).locator('[data-test="upload-refusals"]');
  await expect(refusals).toContainText('clip.mov');
  await expect(refusals).toContainText('Dit bestandstype kan niet worden gebruikt');

  await uploadSteps(page, [{}, {}, {}]);
  await expect(ownCards(page)).toHaveCount(3, { timeout: 30_000 });
});

test('het voorbeeld heeft de vorm van de video', async ({ browser }) => {
  const { page } = await newOrganisation(t, browser, 'vorm');
  await page.goto('/videos');
  for (const [file, ratio] of [['valid-512x256.mp4', 2], ['square-1024x1024.mp4', 1], ['portrait-360x640.mp4', 360 / 640]]) {
    await page.locator('[data-test="file-input"]').setInputFiles([videoFixture(file)]);
    const preview = uploadDialog(page).locator('.preview');
    await expect(preview).toHaveAttribute('style', /data:image/);
    const shape = await preview.evaluate(async (el) => {
      const image = new Image();
      image.src = el.style.backgroundImage.slice(5, -2);
      await image.decode();
      return image.width / image.height;
    });
    expect(shape, file).toBeCloseTo(ratio, 1);
    await uploadDialog(page).getByRole('button', { name: 'Sluiten' }).click();
  }
});

test('een dubbelklik op "Uploaden" start één video', async ({ browser }) => {
  const { page } = await newOrganisation(t, browser, 'dubbel');
  await page.goto('/videos');
  await holdUploads(page);
  await page.locator('[data-test="file-input"]').setInputFiles(VALID.map(videoFixture));
  await expect(step(page)).toHaveText('1 van 3');
  await expect(uploadDialog(page).locator('[data-test="upload-start"]')).toBeEnabled();
  await uploadDialog(page).locator('[data-test="upload-start"]').dblclick();
  await expect(step(page)).toHaveText('2 van 3');
  await page.waitForTimeout(500);
  await expect(step(page)).toHaveText('2 van 3');
  await expect(page.locator('[data-test="panel"] [data-test="upload-row"]')).toHaveCount(1);
});

test('alles lukt met alleen het toetsenbord', async ({ browser }) => {
  test.setTimeout(60_000);
  const { page } = await newOrganisation(t, browser, 'toetsen');
  // Al vanaf het begin luisteren: Enter is anders sneller dan het inschakelen van dit onderscheppen.
  const chooser = page.waitForEvent('filechooser');
  await page.goto('/videos');
  const choose = page.locator('[data-test="choose-files"]');
  for (let i = 0; i < 30 && !(await choose.evaluate((el) => el === document.activeElement)); i++) await page.keyboard.press('Tab');
  await expect(choose).toBeFocused();
  await page.keyboard.press('Enter');
  await (await chooser).setFiles(VALID.map(videoFixture));

  // Stap 1: naam typen en met de pijltjes "Publiek" kiezen; de focus staat al in "Naam".
  const dialog = uploadDialog(page);
  await expect(dialog.locator('[data-test="entry-name"]')).toBeFocused();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.type('Eerste');
  await page.keyboard.press('Tab');
  await expect(dialog.locator('[data-test="availability-button"]')).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(dialog.locator('[data-test="availability-button"]')).toHaveText('Publiek');
  await expect(dialog.locator('[data-test="availability-button"]')).toBeFocused();
  await expect(dialog.locator('[data-test="upload-start"]')).toBeEnabled(); // tijdens de controle slaat Tab de knop over
  for (let i = 0; i < 6 && !(await dialog.locator('[data-test="upload-start"]').evaluate((el) => el === document.activeElement)); i++) await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');

  // Stap 2: Enter in "Naam" uploadt. Stap 3: de prullenbak staat vóór "Naam".
  await expect(step(page)).toHaveText('2 van 3');
  await expect(dialog.locator('[data-test="entry-name"]')).toBeFocused();
  await expect(dialog.locator('[data-test="upload-start"]')).toBeEnabled();
  await page.keyboard.press('Enter');
  await expect(step(page)).toHaveText('3 van 3');
  await page.keyboard.press('Shift+Tab');
  await expect(dialog.locator('[data-test="remove-entry"]')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(dialog).toHaveCount(0);

  await expect(ownCards(page)).toHaveCount(2, { timeout: 30_000 });
  await expectAvailability(page, 'Eerste', 'Publiek');
});

for (const width of [1024, 800, 375]) {
  test(`op ${width} px valt er niets buiten beeld`, async ({ browser }) => {
    const { page } = await newOrganisation(t, browser, `breed-${width}`);
    await page.goto('/videos');
    await uploadVideos(page, [{ file: VALID[0], name: `Breed ${width}` }]); // zonder video's zijn er geen filters
    await page.setViewportSize({ width, height: 768 });
    await page.goto('/videos');
    await expect(ownCards(page)).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    expect(await insideScreen(page, page.locator('[data-test="drop-zone"]'))).toBe(true);
    await page.locator('[data-test="file-input"]').setInputFiles([videoFixture(VALID[0])]);
    await uploadDialog(page).locator('[data-test="availability-button"]').click();
    const menu = uploadDialog(page).getByRole('menu');
    await expect(menu).toBeInViewport({ ratio: 1 });
    for (const value of ['private', 'selective', 'public']) {
      // Niets ligt over de keuze heen en het venster kapt hem niet af.
      await uploadDialog(page).locator(`[data-test="pick-${value}"]`).click({ trial: true, timeout: 5000 }).catch((error) => {
        if (value !== 'selective') throw error; // staat uit zonder andere organisaties
      });
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}
