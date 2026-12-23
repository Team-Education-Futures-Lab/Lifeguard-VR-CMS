import { test, expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { createCourse, openCourse } from '../../helpers/course.js';
import { createTracker } from '../../helpers/org-api.js';
import { holdUploads, uploadDialog, videoFixture } from '../../helpers/video-upload.js';
import { newOrganisation, overlaps } from './helpers.js';

// Spec 023, US4: uploaden gaat in de cursuseditor precies zoals in de videobibliotheek.

const t = createTracker();
test.afterEach(() => t.cleanup());

const FILES = ['valid-512x256.mp4', 'clip.mov', 'corrupt.mp4', 'h265-512x256.mp4', 'too-large-6144x3072.mp4'];

/** Opent de editor met de sidebar van het eerste videoblok open. */
async function openVideoBlock(page, org, tag) {
  const course = await createCourse(await t.login(org.loginCode), { name: uniqueName(`023 ${tag}`) });
  await openCourse(page, course.id);
  await page.locator('[data-test="block"]').filter({ hasText: 'Kies een video' }).first().click();
  await expect(page.locator('[data-test="upload-video"]')).toBeVisible();
  return page.locator('aside.panel');
}

/** Biedt de bestanden aan en schrijft per stap op wat het venster zegt; uploadt wat kan. */
async function walkThrough(page, opener) {
  const seen = [];
  const chooser = page.waitForEvent('filechooser');
  await opener.click();
  await (await chooser).setFiles(FILES.map(videoFixture));
  const dialog = uploadDialog(page);
  seen.push(await dialog.locator('[data-test="upload-refusals"] li').allInnerTexts());
  const count = FILES.length - 1;
  for (let i = 1; i <= count; i++) {
    // "2 van 4" telt de gestarte video's en wat er nog in de lijst staat.
    await expect(dialog.locator('[data-test="checking"]')).toHaveCount(0);
    const start = dialog.locator('[data-test="upload-start"]');
    const enabled = await start.isEnabled();
    seen.push({
      step: await dialog.locator('[data-test="step"]').allInnerTexts(),
      labels: await dialog.locator('.label').allInnerTexts(),
      availability: await dialog.locator('[data-test="availability-button"]').innerText(),
      problem: await dialog.locator('[data-test="problem"]').allInnerTexts(),
      mode: await dialog.locator('[data-test="video-mode-info"]').allInnerTexts(),
      enabled,
    });
    const file = await dialog.locator('.file').innerText();
    await (enabled ? start : dialog.locator('[data-test="remove-entry"]')).click();
    if (i < count) await expect(dialog.locator('.file')).not.toHaveText(file);
  }
  await expect(dialog).toHaveCount(0);
  // De server weigert corrupt.mp4; de reden staat in de voortgang.
  const panel = page.locator('[data-test="panel"]');
  await expect(panel.locator('[data-state="rejected"]')).toHaveCount(1, { timeout: 30_000 });
  await expect(panel.locator('[data-state="done"]')).toHaveCount(1, { timeout: 30_000 });
  seen.push((await panel.locator('[data-test="upload-row"]').allInnerTexts()).map((text) => text.replace(/\s+/g, ' ')));
  return seen;
}

test('dezelfde bestanden geven in bibliotheek en editor dezelfde stappen en teksten', async ({ browser }) => {
  test.setTimeout(120_000);
  const library = await newOrganisation(t, browser, 'bibliotheek');
  await library.page.goto('/videos');
  const inLibrary = await walkThrough(library.page, library.page.locator('[data-test="choose-files"]'));
  expect(inLibrary[0]).toHaveLength(1);
  expect(inLibrary.filter((s) => s.problem?.length)).toHaveLength(2);

  const editor = await newOrganisation(t, browser, 'editor');
  const panel = await openVideoBlock(editor.page, editor.org, 'zelfde');
  await expect(editor.page.locator('[data-test="drop-zone"]')).toHaveCount(0);
  await editor.page.locator('[data-test="add-question"]').click(); // nog niet opgeslagen
  await expect(editor.page.locator('[data-test="block"]')).toHaveCount(4);
  await editor.page.getByRole('button', { name: 'Alles in beeld' }).click();
  await editor.page.locator('[data-test="block"]').filter({ hasText: 'Kies een video' }).first().click();
  const inEditor = await walkThrough(editor.page, editor.page.locator('[data-test="upload-video"]'));

  expect(inEditor).toEqual(inLibrary);
  await expect(editor.page).toHaveURL(/\/courses\/\d+/);
  await expect(editor.page.locator('[data-test="block"]')).toHaveCount(4);
  // Alleen de eigen: tests die tegelijk draaien, kunnen publieke video's hebben klaargezet.
  await expect(panel.locator('[data-test="video-option"]').filter({ has: editor.page.locator('.owner.own') })).toHaveCount(1);
});

for (const width of [1280, 1024, 800]) {
  test(`op ${width} px bedekt de voortgang de videolijst en "Verwijderen" niet`, async ({ browser }) => {
    test.setTimeout(60_000);
    const { org, page } = await newOrganisation(t, browser, `naast-${width}`);
    await page.setViewportSize({ width, height: 768 });
    const panel = await openVideoBlock(page, org, `naast ${width}`);
    const release = await holdUploads(page);
    const chooser = page.waitForEvent('filechooser');
    await page.locator('[data-test="upload-video"]').click();
    await (await chooser).setFiles([videoFixture('valid-512x256.mp4')]);
    await uploadDialog(page).locator('[data-test="upload-start"]').click();

    const progress = page.locator('[data-test="panel"]');
    await expect(progress).toBeVisible();
    await expect(panel.locator('[data-test="upload-row"]')).toBeVisible();
    expect(await overlaps(progress, panel)).toBe(false);
    expect(await overlaps(page.locator('[data-test="circle"]'), panel)).toBe(false);
    expect(await overlaps(page.locator('[data-test="circle"]'), page.locator('.tools.right'))).toBe(false); // de zoomknoppen
    await expect(progress).toBeInViewport({ ratio: 1 });
    await panel.locator('[data-test="remove-step"]').click({ trial: true });
    release();
  });
}
