import { test, expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { createTracker } from '../../helpers/org-api.js';
import { createCourse, openCourse } from '../../helpers/course.js';
import { card, holdUploads, videoFixture } from '../../helpers/video-upload.js';

// Spec 022 US2: een video uploaden vanuit het videoblok, zonder de editor te verlaten.

const t = createTracker();
test.afterEach(() => t.cleanup());

/** Het voorbeeld van een nieuwe cursus: een vraag en twee videoblokken zonder video. */
async function openExample(browser, tag) {
  const org = await t.organisation({ name: uniqueName(`E2E-022-${tag}`) });
  const course = await createCourse(await t.login(org.loginCode), { name: uniqueName(`022 ${tag} cursus`) });
  const page = await t.pageAs(browser, org.loginCode);
  await openCourse(page, course.id);
  const [first, second] = course.steps.filter((s) => s.stepType === 'video').map((s) => page.locator(`.vue-flow__node[data-id="s${s.id}"] [data-test="block"]`));
  return { page, first, second, panel: page.locator('aside.panel') };
}
const dialogOf = (page) => page.getByRole('dialog', { name: 'Video toevoegen' });

async function chooseFile(page, panel, name) {
  const chooser = page.waitForEvent('filechooser');
  await panel.getByRole('button', { name: 'Video uploaden' }).click();
  await (await chooser).setFiles(videoFixture('valid-512x256.mp4'));
  await dialogOf(page).getByLabel('Naam').fill(name);
}

test('uploaden, verder werken aan een ander blok en daarna kiezen, zonder de editor te verlaten', async ({ browser }) => {
  const { page, first, second, panel } = await openExample(browser, 'upload');
  const name = uniqueName('022 nieuwe video');
  await page.locator('[data-test="add-question"]').click(); // een wijziging die nog niet is opgeslagen
  await expect(page.locator('[data-test="block"]')).toHaveCount(4);
  const release = await holdUploads(page);

  await page.getByRole('button', { name: 'Alles in beeld' }).click();
  await first.click();
  await chooseFile(page, panel, name);
  await dialogOf(page).getByRole('button', { name: 'Uploaden' }).click();

  const row = panel.locator('[data-test="upload-row"]');
  await expect(row).toContainText(name);
  await expect(row.getByRole('progressbar', { name })).toBeVisible();
  await expect(panel.locator('[data-test="video-option"]').filter({ hasText: name })).toHaveCount(0); // er kunnen publieke video's van anderen staan

  await page.locator('[data-test="close-panel"]').click(); // de voortgang ligt over een deel van het canvas (spec 023)
  await second.click();
  await expect(row).toContainText(name);
  await first.click();
  release();

  const option = panel.locator('[data-test="video-option"]').filter({ hasText: name });
  await expect(option).toBeVisible({ timeout: 30_000 });
  await expect(row).toHaveCount(0);
  await expect(first).toContainText('Kies een video'); // niet vanzelf gekozen
  await option.click();
  await expect(first).toContainText(name);
  await expect(page.locator('[data-test="block"]')).toHaveCount(4);

  await page.locator('[data-test="save"]').click();
  await expect(page.locator('[data-test="save"]')).toHaveText('Opgeslagen');
  await page.goto('/videos');
  await expect(card(page, name)).toBeVisible();
});

test('Escape in het uploadvenster sluit alleen het venster, en de focus gaat terug naar de knop', async ({ browser }) => {
  const { page, first, panel } = await openExample(browser, 'escape');
  await first.click();
  await chooseFile(page, panel, 'Toch niet');
  await page.keyboard.press('Escape');
  await expect(dialogOf(page)).toHaveCount(0);
  await expect(panel).toBeVisible();
  await expect(page.locator('[data-test="block"]')).toHaveCount(3);
  await expect(panel.getByRole('button', { name: 'Video uploaden' })).toBeFocused();
});

test('een geweigerde video staat met de oorzaak in de lijst tot "Sluiten"', async ({ browser }) => {
  const { page, first, panel } = await openExample(browser, 'geweigerd');
  const message = 'Dit bestand is beschadigd of geen geldige video.';
  await page.route('**/api/organisation/video-uploads**', (route) =>
    route.fulfill({ status: 422, contentType: 'application/json', body: JSON.stringify({ error: { code: 'video_unreadable', message } }) }));
  await first.click();
  await chooseFile(page, panel, 'Kapotte video');
  await dialogOf(page).getByRole('button', { name: 'Uploaden' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0); // geen los venster (spec 023)

  const row = panel.locator('[data-test="upload-row"]');
  await expect(row).toHaveAttribute('data-state', 'rejected');
  await expect(row).toContainText(message);
  await row.getByRole('button', { name: 'Sluiten' }).click();
  await expect(row).toHaveCount(0);
});

test('op 1024 px is "Verwijderen" te klikken met een lopende upload', async ({ browser }) => {
  const { page, first, panel } = await openExample(browser, 'smal');
  await page.setViewportSize({ width: 1024, height: 700 });
  const release = await holdUploads(page);
  await first.click();
  await chooseFile(page, panel, 'Loopt nog');
  await dialogOf(page).getByRole('button', { name: 'Uploaden' }).click();
  await expect(page.locator('[data-test="circle"]')).toBeVisible();
  expect(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await panel.evaluate((el) => el.scrollTo(0, el.scrollHeight));
  await panel.locator('[data-test="remove-step"]').click({ timeout: 5000 }); // Playwright weigert als er iets overheen ligt
  await expect(page.locator('[data-test="block"]')).toHaveCount(2);
  release();
});

test('het uploadvenster blijft staan als een nieuw blok intussen wordt opgeslagen', async ({ browser }) => {
  const { page, panel } = await openExample(browser, 'traag');
  let answer;
  const gate = new Promise((resolve) => (answer = resolve));
  await page.route(/\/api\/organisation\/courses\/\d+$/, async (route) => {
    if (route.request().method() === 'PUT') await gate;
    await route.continue().catch(() => {});
  });
  await page.locator('[data-test="add-video"]').click();
  await page.locator('[data-test="save"]').click();
  await chooseFile(page, panel, 'Mijn naam');
  const saved = page.waitForResponse((r) => r.request().method() === 'PUT' && r.ok());
  answer();
  await saved;
  await expect(page.locator('[data-test="save"]')).toHaveText('Opgeslagen');
  await expect(dialogOf(page).getByLabel('Naam')).toHaveValue('Mijn naam');
  await dialogOf(page).getByRole('button', { name: 'Uploaden' }).click();
  await expect(panel.locator('[data-test="video-option"]').filter({ hasText: 'Mijn naam' })).toBeVisible({ timeout: 30_000 });
});
