import { test, expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { createCourse, openCourse, openStep } from '../../helpers/course.js';
import { createTracker } from '../../helpers/org-api.js';
import { card, openLibraryAs, ownCards, uploadDialog, videoFixture } from '../../helpers/video-upload.js';

// Spec 026, US3: de prullenbak slaat een fout bestand over; alleen het kruisje sluit het venster.

const t = createTracker();
test.afterEach(() => t.cleanup());

const GOOD = 'valid-512x256.mp4';
const WRONG = 'too-large-6144x3072.mp4'; // te hoge resolutie: dat ziet de browser zelf
const ALSO_GOOD = 'valid-silent-1024x512.mp4';
const button = (page, name) => uploadDialog(page).locator(`[data-test="${name}"]`);
const file = (page) => uploadDialog(page).locator('.file');

/** Start het eerste bestand, slaat het foute over en start het derde. */
async function skipTheWrongOne(page) {
  await expect(file(page)).toContainText(GOOD);
  await button(page, 'upload-start').click();
  await expect(button(page, 'problem')).toBeVisible();
  await expect(uploadDialog(page).locator('.modal-foot button')).toHaveText(['Uploaden']);
  await button(page, 'remove-entry').dblclick(); // de tweede klik telt niet
  await expect(file(page)).toContainText(ALSO_GOOD);
  await expect(button(page, 'entry-name')).toBeFocused();
  await button(page, 'upload-start').click();
  await expect(uploadDialog(page)).toHaveCount(0);
}

test('een fout bestand overslaan in de videobibliotheek kost geen goede bestanden', async ({ browser }) => {
  test.setTimeout(90_000);
  const page = await openLibraryAs(t, browser, await t.organisation({ name: uniqueName('E2E-026-fout') }));
  const choose = (...names) => page.locator('[data-test="file-input"]').setInputFiles(names.map(videoFixture));
  await choose(GOOD, WRONG, ALSO_GOOD);
  await skipTheWrongOne(page);
  await expect(ownCards(page)).toHaveCount(2, { timeout: 30_000 });
  for (const name of [GOOD, ALSO_GOOD]) await expect(card(page, name.replace('.mp4', ''))).toBeVisible();

  // Het kruisje sluit het venster; wat al gestart is, loopt door.
  await choose(GOOD, GOOD, GOOD);
  await button(page, 'entry-name').fill('Alleen deze');
  await button(page, 'upload-start').click();
  await expect(button(page, 'step')).toHaveText('2 van 3');
  await uploadDialog(page).getByRole('button', { name: 'Sluiten' }).click();
  await expect(uploadDialog(page)).toHaveCount(0);
  await expect(card(page, 'Alleen deze')).toBeVisible({ timeout: 30_000 });
  await page.reload();
  await expect(ownCards(page)).toHaveCount(3);
});

test('overslaan werkt ook vanuit een videoblok', async ({ browser }) => {
  test.setTimeout(90_000);
  const org = await t.organisation({ name: uniqueName('E2E-026-blok') });
  const course = await createCourse(await t.login(org.loginCode), { name: uniqueName('026 cursus') });
  const page = await t.pageAs(browser, org.loginCode);
  await openCourse(page, course.id);
  const panel = await openStep(page, 'Kies een video');
  const chooser = page.waitForEvent('filechooser');
  await panel.locator('[data-test="upload-video"]').click();
  await (await chooser).setFiles([GOOD, WRONG, ALSO_GOOD].map(videoFixture));
  await skipTheWrongOne(page);
  const own = panel.locator('[data-test="video-option"]').filter({ has: page.locator('.owner.own') });
  for (const name of [GOOD, ALSO_GOOD]) {
    await expect(own.filter({ hasText: name.replace('.mp4', '') })).toHaveCount(1, { timeout: 30_000 });
  }
});
