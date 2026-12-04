import { test, expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { ADMIN_STATE, createTracker } from '../../helpers/org-api.js';
import { openLibraryAs, uploadVideos } from '../../helpers/video-upload.js';

// Spec 014, US2: de beheerder wijzigt en verwijdert een video van een organisatie, met dezelfde regels
// als de eigenaar, en beide acties staan in het logboek.
test.use({ storageState: ADMIN_STATE });

const t = createTracker();
test.afterEach(() => t.cleanup());

const row = (page, name) => page.locator('[data-test="video"]').filter({ hasText: name });

test('US2: wijzigen, beschikbaarheid beperken, verwijderen en het logboek', async ({ page, browser }) => {
  test.setTimeout(120_000);
  const owner = await t.organisation({ name: uniqueName('E2E-014-US2-EIGENAAR') });
  const other = await t.organisation({ name: uniqueName('E2E-014-US2-ANDER') });
  const otherApi = await t.login(other.loginCode);
  const orgPage = await openLibraryAs(t, browser, owner);
  const name = uniqueName('US2-014 video');
  await uploadVideos(orgPage, [{ file: 'valid-512x256.mp4', name, visibility: 'public' }]);
  const seenByOther = async (videoName) =>
    (await (await otherApi.get('/api/organisation/videos')).json()).videos.some((v) => v.name === videoName);
  expect(await seenByOther(name)).toBe(true);

  await page.goto('/admin/videos');
  await page.locator('[data-test="search"]').fill(name);
  await row(page, name).getByRole('button', { name: `${name} openen` }).click();
  const dialog = page.getByRole('dialog');

  // Een lege naam geeft dezelfde melding als bij de eigenaar.
  await dialog.locator('[data-test="edit"]').click();
  await expect(dialog.locator('[data-test="edit-note"]')).toContainText(owner.name);
  await dialog.locator('[data-test="edit-name"]').fill('');
  await dialog.locator('[data-test="save"]').click();
  await expect(dialog.getByText('Vul een naam in.')).toBeVisible();

  // Nieuwe naam en "Alleen eigen organisatie": eerst de bevestiging, daarna ziet de ander hem niet meer.
  const renamed = `${name} gewijzigd`;
  await dialog.locator('[data-test="edit-name"]').fill(renamed);
  await dialog.locator('[data-test="visibility-private"]').check();
  await dialog.locator('[data-test="save"]').click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Wijzigen' }).click();
  await expect(page.getByText('Wijzigingen opgeslagen')).toBeVisible();
  await expect(dialog.locator('[data-test="availability-text"]')).toContainText('Alleen eigen organisatie');
  expect(await seenByOther(renamed)).toBe(false);

  // Verwijderen.
  await dialog.locator('[data-test="delete"]').click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Verwijderen' }).click();
  await expect(page.getByText('Video verwijderd')).toBeVisible();
  await expect(row(page, renamed)).toHaveCount(0);

  // Het logboek toont beide acties bij de eigenaar.
  await page.goto('/admin/log');
  const logRows = page.locator('tbody tr').filter({ hasText: owner.name });
  await expect(logRows.filter({ hasText: 'Video verwijderd' })).toContainText(renamed);
  await expect(logRows.filter({ hasText: 'Video gewijzigd' })).toContainText('naam:');
});
