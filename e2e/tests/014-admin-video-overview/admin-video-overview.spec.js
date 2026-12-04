import { test, expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { createCourse, draftSteps, saveCourse } from '../../helpers/course.js';
import { ADMIN_STATE, createTracker } from '../../helpers/org-api.js';
import { openLibraryAs, uploadVideos } from '../../helpers/video-upload.js';

// Spec 014, US1 en US3: het videooverzicht van de beheerder, met gebruik in cursussen, filters, het venster,
// de schakelaar "Verwijderd, nog op de server" en de opslagruimte. De beheerder kijkt in de pagina; de
// organisatie zet haar video's en cursus klaar via het scherm en de API.
test.use({ storageState: ADMIN_STATE });

const t = createTracker();
test.afterEach(() => t.cleanup());

const row = (page, name) => page.locator('[data-test="video"]').filter({ hasText: name });

/** Een organisatie met twee video's; de eerste zit in het concept van een cursus. */
async function organisationWithVideos(browser, tag) {
  const org = await t.organisation({ name: uniqueName(`E2E-014-${tag}`) });
  const api = await t.login(org.loginCode);
  const orgPage = await openLibraryAs(t, browser, org);
  const used = uniqueName(`${tag}-014 gebruikt`);
  const unused = uniqueName(`${tag}-014 ongebruikt`);
  await uploadVideos(orgPage, [
    { file: 'valid-512x256.mp4', name: used, visibility: 'private' },
    { file: 'valid-opus-audio-512x256.mp4', name: unused, visibility: 'private' },
  ]);
  const { videos } = await (await api.get('/api/organisation/videos')).json();
  const idOf = (name) => videos.find((v) => v.name === name).id;

  const courseName = uniqueName(`${tag}-014 cursus`);
  const created = await createCourse(api, { name: courseName });
  const firstVideoStep = created.steps.find((s) => s.stepType === 'video');
  await saveCourse(api, created, draftSteps(created).map((s) => (s.id === firstVideoStep.id ? { ...s, videoId: idOf(used) } : s)));
  return { org, api, orgPage, used, unused, usedId: idOf(used), courseName };
}

test('US1: overzicht met gebruik, filters, venster en verwijderde video die nog op de server staat', async ({ page, browser }) => {
  test.setTimeout(120_000);
  const { org, api, used, unused, usedId, courseName } = await organisationWithVideos(browser, 'US1');

  await page.goto('/admin/videos');
  await expect(page.getByRole('heading', { name: "Video's" })).toBeVisible();

  // Zoeken op de organisatie toont haar twee video's met eigenaar en gebruik (FR-003, FR-005).
  await page.locator('[data-test="search"]').fill(org.name);
  await expect(page.locator('[data-test="video"]')).toHaveCount(2);
  await expect(row(page, used).locator('[data-test="owner"]')).toHaveText(org.name);
  await expect(row(page, used).locator('[data-test="usage"]')).toHaveText('In 1 cursus (concept)');
  await expect(row(page, unused).locator('[data-test="usage"]')).toHaveText('Niet in gebruik');

  // Filter "Niet in gebruik".
  await page.locator('[data-test="usage-filter"]').selectOption('unused');
  await expect(page.locator('[data-test="video"]')).toHaveCount(1);
  await expect(row(page, unused)).toBeVisible();
  await page.locator('[data-test="usage-filter"]').selectOption('all');

  // Het venster toont de cursus met de organisatie; na sluiten staat de zoekterm er nog (FR-007).
  await row(page, used).getByRole('button', { name: `${used} openen` }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.locator('[data-test="course"]')).toHaveText(new RegExp(`${courseName}.*${org.name}`));
  await dialog.locator('[data-test="close"]').click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('[data-test="search"]')).toHaveValue(org.name);
  await expect(page.locator('[data-test="video"]')).toHaveCount(2);

  // Geen resultaat → "Geen video's gevonden" → "Filters wissen" (FR-006).
  await page.locator('[data-test="search"]').fill(uniqueName('bestaat niet'));
  await expect(page.locator('[data-test="no-results"]')).toContainText("Geen video's gevonden");
  await page.locator('[data-test="clear-filters"]').click();
  await expect(page.locator('[data-test="search"]')).toHaveValue('');

  // De organisatie verwijdert de gebruikte video: hij staat alleen nog onder de schakelaar (FR-020 – FR-023).
  expect((await api.delete(`/api/organisation/videos/${usedId}`)).status()).toBe(204);
  await page.reload();
  await page.locator('[data-test="search"]').fill(org.name);
  await expect(row(page, used)).toHaveCount(0);
  await page.locator('[data-test="deleted-held"]').check();
  await expect(row(page, used).locator('[data-test="deleted"]')).toHaveText('Verwijderd');
  await row(page, used).getByRole('button', { name: `${used} openen` }).click();
  await expect(dialog.locator('[data-test="deleted-explanation"]')).toContainText('staat nog op de server');
  await expect(dialog.locator('[data-test="course"]')).toContainText(courseName);
  await expect(dialog.locator('[data-test="edit"]')).toHaveCount(0);
  await expect(dialog.locator('[data-test="delete"]')).toHaveCount(0);
  await expect(dialog.locator('[data-test="close"]')).toBeVisible();
});

test('US3: de opslagruimte staat bovenaan', async ({ page }) => {
  await page.goto('/admin/videos');
  const storage = page.locator('[data-test="storage"]');
  await expect(storage).toBeVisible();
  await expect(storage.locator('[data-test="storage-line"]')).toContainText('GB gebruikt van');
  await expect(storage.getByRole('progressbar')).toBeVisible();
});

test('een organisatie komt niet op het videooverzicht van de beheerder', async ({ browser }) => {
  const org = await t.organisation({ name: uniqueName('E2E-014-AFSCHERMING') });
  const page = await t.pageAs(browser, org.loginCode);
  await page.goto('/admin/videos');
  await expect(page).toHaveURL(/\/admin\/login/);
});
