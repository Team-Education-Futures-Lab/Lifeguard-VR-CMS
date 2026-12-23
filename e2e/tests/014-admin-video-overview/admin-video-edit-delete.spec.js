import { test, expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { ADMIN_STATE, createTracker } from '../../helpers/org-api.js';
import { expectAvailability, openLibraryAs, pickOnCard, uploadVideos } from '../../helpers/video-upload.js';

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
  // Wijzigen gaat op de kaart, net als in de videobibliotheek (spec 026, FR-053). Een lege naam verandert niets.
  const rename = async (from, to) => {
    await row(page, from).locator('[data-test="edit-name"]').click();
    await page.locator('[data-test="name-input"]').fill(to);
    await page.keyboard.press('Enter');
  };
  await rename(name, '');
  await expect(row(page, name).locator('[data-test="name"]')).toHaveText(name);
  const renamed = `${name} gewijzigd`;
  await rename(name, renamed);
  await expect(row(page, renamed).locator('.name [data-test="save-state"]')).toHaveText('Opgeslagen');

  // Privé: geen vraag, want niemand gebruikt hem (spec 026). De ander ziet hem niet meer.
  await pickOnCard(page, renamed, 'private');
  await expectAvailability(page, renamed, 'Privé');
  expect(await seenByOther(renamed)).toBe(false);

  // Verwijderen.
  await row(page, renamed).locator('[data-test="delete"]').click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Verwijderen' }).click();
  await expect(page.getByText('Video verwijderd')).toBeVisible();
  await expect(row(page, renamed)).toHaveCount(0);

  // Het logboek toont beide acties bij de eigenaar.
  await page.goto('/admin/log');
  const logRows = page.locator('tbody tr').filter({ hasText: owner.name });
  await expect(logRows.filter({ hasText: 'Video verwijderd' })).toContainText(renamed);
  // Met veel tests tegelijk kan de eerdere regel al op de volgende pagina staan.
  const edited = logRows.filter({ hasText: 'Video gewijzigd' });
  if ((await edited.count()) === 0) await page.getByRole('button', { name: 'Volgende' }).click();
  await expect(edited.filter({ hasText: 'naam:' })).toHaveCount(1);
  await expect(edited.filter({ hasText: 'beschikbaarheid:' })).toHaveCount(1);
});
