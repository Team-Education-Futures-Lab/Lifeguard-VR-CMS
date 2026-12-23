import { test, expect } from '@playwright/test';
import { createTracker } from '../../helpers/org-api.js';
import {
  createCompleteCourse, expectCourseVersion, expectPublishState, openCourse, openCourseMenu, openUnpublish, publishInEditor,
} from '../../helpers/course.js';
import { pickAvailability } from '../../helpers/sharing.js';

// Spec 021, US1 (FR-001 t/m FR-010): één knop met drie toestanden, die eerst zelf opslaat.

const t = createTracker();
test.afterEach(() => t.cleanup());

test('US1: publiceren, bijwerken en van de bril halen met één knop', async ({ browser }) => {
  test.setTimeout(120_000);
  const { api, page, course } = await createCompleteCourse(t, browser, '021-US1');
  // Een opvallende huisstijl verandert de kleuren van de knop niet.
  expect((await api.put('/api/organisation/style', { data: { primaryColour: '#c00000' } })).ok()).toBe(true);
  await openCourse(page, course.id);
  const control = page.locator('[data-test="publish-control"]');
  const publish = page.locator('[data-test="publish"]');
  const menu = page.locator('[data-test="publish-menu"]');
  const block = page.locator('[data-test="block"]').filter({ hasText: 'Wat doe je?' });

  // Niet gepubliceerd: geen pijltje en geen menu.
  await expectPublishState(page, 'off');
  await expect(control).toHaveCSS('background-color', 'rgb(24, 25, 28)');
  await expect(control).toHaveCSS('color', 'rgb(255, 255, 255)');
  await expect(publish).toHaveAccessibleName('Niet gepubliceerd: Publiceren op de VR-brillen');
  await expect(menu).toHaveCount(0);
  await publishInEditor(page);
  await expect(page.getByText('Gepubliceerd als versie 1')).toBeVisible();

  // Alles bijgewerkt: de hele knop opent het menu, ook met het toetsenbord.
  await expectPublishState(page, 'current');
  await expect(control).toHaveCSS('background-color', 'rgb(19, 90, 99)');
  await expect(publish).toHaveCount(0);
  await expect(menu).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('menuitem')).toHaveText(['Van bril halen']);
  await expect(page.getByRole('menuitem')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();

  // Een andere beschikbaarheid verandert de knop niet (FR-025).
  await pickAvailability(page, 'public');
  await page.locator('[data-test="warning-continue"]').click();
  await expect(page.locator('[data-test="availability-button"]')).toHaveText('Publiek');
  await expectPublishState(page, 'current');

  // Een blokwijziging: meteen "Bijwerken", zonder op te slaan. Het pijltje opent alleen het menu.
  await block.click();
  await page.getByRole('complementary').locator('[data-test="question"]').fill('Wat doe je als eerste?');
  await expectPublishState(page, 'outdated');
  await expect(control).toHaveCSS('background-color', 'rgb(242, 168, 29)');
  await expect(control).toHaveCSS('color', 'rgb(36, 24, 0)');
  await expect(publish).toHaveAccessibleName('Niet bijgewerkt: Bijwerken op de VR-brillen');
  await menu.click();
  await expect(page.getByRole('menuitem')).toHaveText(['Van bril halen']);
  await page.keyboard.press('Escape');

  // Bijwerken: zonder venster naar versie 2.
  await publish.click();
  await expect(page.getByText('Bijgewerkt naar versie 2')).toBeVisible();
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  await expectPublishState(page, 'current');
  await expectCourseVersion(page, /^Versie 2 · /);

  // Alleen een andere titel telt ook als wijziging (FR-024).
  const details = await openCourseMenu(page);
  await details.getByRole('textbox', { name: 'Titel' }).fill('Andere titel');
  await expect(details.locator('[data-test="details-state"]')).toHaveText('Opgeslagen');
  await page.keyboard.press('Escape');
  await expectPublishState(page, 'outdated');

  // Van de bril halen: eerst annuleren, dan bevestigen.
  let confirm = await openUnpublish(page);
  await confirm.getByRole('button', { name: 'Annuleren' }).click();
  await expectPublishState(page, 'outdated');
  confirm = await openUnpublish(page);
  await confirm.getByRole('button', { name: 'Van bril halen' }).click();
  await expect(page.getByText('Cursus is van de bril gehaald')).toBeVisible();
  await expectPublishState(page, 'off');
  await expect(publish).toContainText('Publiceren');
});
