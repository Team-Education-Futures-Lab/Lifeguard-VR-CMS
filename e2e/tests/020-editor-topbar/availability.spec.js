import { test, expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { createTracker } from '../../helpers/org-api.js';
import { createCompleteCourse, createCourse, expectPublishState, openCourse, openCourseMenu } from '../../helpers/course.js';
import { libraryCard } from '../../helpers/sharing.js';

// Spec 020, US2 (FR-013 t/m FR-018): de beschikbaarheid staat op een eigen knop en is ook vóór het publiceren te
// kiezen; andere organisaties zien de cursus pas na het publiceren.

const t = createTracker();
test.afterEach(() => t.cleanup());

test('US2: een nieuwe cursus op Publiek zetten en daarna publiceren', async ({ browser }) => {
  test.setTimeout(120_000);
  const { page, course } = await createCompleteCourse(t, browser, '020-US2');
  const other = await t.organisation({ name: uniqueName('E2E-020-US2-B') });
  const otherPage = await t.pageAs(browser, other.loginCode);
  await openCourse(page, course.id);
  const button = page.locator('[data-test="availability-button"]');

  await expect(button).toHaveText('Privé');
  await expect(button).toHaveCSS('background-color', 'rgb(63, 67, 74)');
  await expect(page.getByRole('button', { name: 'Beschikbaarheid: Privé', exact: true })).toBeVisible();

  // Met het toetsenbord openen (FR-031).
  await button.focus();
  await page.keyboard.press('Enter');
  const menu = page.getByRole('menu', { name: 'Beschikbaarheid' });
  await expect(page.locator('[data-test="availability-dialog"]')).toHaveCount(0);
  await expect(menu.getByRole('menuitemradio')).toHaveText(['Privé', 'Selectief', 'Publiek']);

  // Alleen Selectief opent een venster: de keuze van de organisaties. Annuleren verandert niets.
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Organisaties kiezen' });
  await expect(dialog).toContainText('Jouw organisatie houdt altijd toegang.');
  await expect(dialog.locator('[data-test="availability-not-live"]')).toHaveText('Andere organisaties zien deze cursus pas nadat je hem publiceert.');
  await dialog.getByRole('checkbox', { name: other.name }).check();
  await dialog.getByRole('checkbox', { name: other.name }).uncheck();
  await expect(dialog.locator('[data-test="no-organisation"]')).toHaveText('Kies minstens één organisatie.');
  await dialog.getByRole('button', { name: 'Annuleren' }).click();
  await expect(button).toHaveText('Privé');

  // Publiek geldt meteen, zonder venster.
  await button.click();
  await page.locator('[data-test="pick-public"]').click();
  await expect(menu).toHaveCount(0);
  await expect(dialog).toHaveCount(0);
  await expect(button).toHaveText('Publiek');
  await expect(button).toHaveCSS('background-color', 'rgb(36, 83, 58)');

  // Blijft staan na herladen; de ander ziet de cursus nog niet.
  await page.reload();
  await expect(button).toHaveText('Publiek');
  await expectPublishState(page, 'off');
  await otherPage.goto('/course-library?tab=discover');
  await expect(otherPage.getByRole('heading', { name: 'Cursusbibliotheek' })).toBeVisible();
  await expect(libraryCard(otherPage, course.name)).toHaveCount(0);

  // Publiceren: de bevestiging noemt de bibliotheek en de waarschuwing over de eigen video's komt nu.
  await page.locator('[data-test="publish"]').click();
  const confirm = page.getByRole('alertdialog', { name: 'Cursus publiceren?' });
  await expect(confirm.locator('[data-test="library-note"]')).toHaveText('Alle organisaties zien hem ook in de cursusbibliotheek.');
  await confirm.locator('[data-test="publish-confirm"]').click();
  await expect(page.locator('[data-test="warning-video"]')).toHaveCount(2);
  await page.locator('[data-test="warning-continue"]').click();
  await expectPublishState(page, 'current');
  await expect(button).toHaveText('Publiek');
  await otherPage.reload();
  await expect(libraryCard(otherPage, course.name)).toBeVisible();
});

test('021 US3: het titelmenu en de topbar tonen altijd dezelfde beschikbaarheid', async ({ browser }) => {
  const org = await t.organisation({ name: uniqueName('E2E-021-US3') });
  const course = await createCourse(await t.login(org.loginCode), { name: uniqueName('US3-021 cursus') });
  const page = await t.pageAs(browser, org.loginCode);
  await openCourse(page, course.id);
  const inBar = page.locator('.left > [data-test="availability-control"] [data-test="availability-button"]');
  const title = page.locator('[data-test="course-menu"]');

  // In het titelmenu kiezen: dezelfde opties, en het menu blijft open.
  const menu = await openCourseMenu(page);
  await menu.locator('[data-test="availability-button"]').click();
  await expect(menu.getByRole('menuitemradio')).toHaveText(['Privé', 'Selectief', 'Publiek']);
  await page.keyboard.press('Escape');
  await expect(menu).toBeVisible();
  await menu.locator('[data-test="availability-button"]').click();
  await menu.locator('[data-test="pick-public"]').click();
  for (const button of [inBar, menu.locator('[data-test="availability-button"]')]) await expect(button).toHaveText('Publiek');
  await expect(title).toHaveAttribute('title', `${course.name}\nBeschikbaarheid: Publiek`);

  // Na herladen staat het er nog; in de topbar kiezen verandert het titelmenu ook.
  await page.reload();
  await expect(inBar).toHaveText('Publiek');
  await inBar.click();
  await page.locator('[data-test="pick-private"]').click();
  await expect(inBar).toHaveText('Privé');
  await expect(title).toHaveAttribute('title', `${course.name}\nBeschikbaarheid: Privé`);
  await expect((await openCourseMenu(page)).locator('[data-test="availability-button"]')).toHaveText('Privé');
});
