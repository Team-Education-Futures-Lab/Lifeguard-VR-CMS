import { test, expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { createCourse, openStep } from '../../helpers/course.js';
import { createTracker } from '../../helpers/org-api.js';
import { loginViaScreen, uploadSteps, videoFixture } from '../../helpers/video-upload.js';

// Spec 026, US4: de uploadknop toont altijd de uploads, en gelukte uploads blijven staan.

const t = createTracker();
test.afterEach(() => t.cleanup());

const ADDED = 'Toegevoegd aan de bibliotheek';

test('de geschiedenis van dit tabblad: na sluiten, op andere pagina\'s, na verversen en na uitloggen', async ({ browser }) => {
  test.setTimeout(150_000);
  const orgA = await t.organisation({ name: uniqueName('E2E-026-hist-A') });
  const orgB = await t.organisation({ name: uniqueName('E2E-026-hist-B') });
  const page = await (await t.browserContext(browser)).newPage();
  await loginViaScreen(page, orgA.loginCode, 'E2e-testwachtwoord-1');
  const menu = (name) => page.getByRole('navigation', { name: 'Hoofdmenu', exact: true }).getByRole('link', { name });
  const circle = page.locator('[data-test="circle"]');
  const panel = page.locator('[data-test="panel"]');
  const rows = panel.locator('[data-test="upload-row"]');
  const upload = async (name) => {
    await page.locator('[data-test="file-input"]').setInputFiles([videoFixture('valid-512x256.mp4')]);
    await uploadSteps(page, [{ name }]);
    await expect(panel.getByText(ADDED).first()).toBeVisible({ timeout: 30_000 });
    await expect(panel).toBeHidden({ timeout: 10_000 });
  };

  // Na het vanzelf sluiten: een klik opent de geschiedenis, en die blijft open.
  await menu('Videobibliotheek').click();
  await upload('Eerste');
  await circle.click();
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText('Eerste');
  await page.waitForTimeout(6_000);
  await expect(panel).toBeVisible();
  await circle.click();

  // Op een andere pagina is de knop er niet; terug op de videobibliotheek staat de geschiedenis er nog.
  await menu('Huisstijl').click();
  await expect(circle).toHaveCount(0);
  await menu('Videobibliotheek').click();
  await upload('Tweede');
  await circle.click();
  await expect(rows).toHaveCount(2);

  // Uitloggen en inloggen als een andere organisatie in hetzelfde tabblad.
  await page.getByRole('button', { name: 'Uitloggen' }).first().click();
  await expect(page).toHaveURL(/\/login/);
  await loginOnThisPage(page, orgB.loginCode);
  await menu('Videobibliotheek').click();
  await circle.click();
  await expect(page.locator('[data-test="uploads-empty"]')).toBeVisible();
  await expect(rows).toHaveCount(0);

  // Na verversen is hij leeg.
  await circle.click();
  await upload('Van B');
  await page.reload();
  await circle.click();
  await expect(page.locator('[data-test="uploads-empty"]')).toBeVisible();
});

/** Inloggen zonder de pagina opnieuw te laden, zodat het tabblad hetzelfde blijft. */
async function loginOnThisPage(page, loginCode) {
  await page.getByRole('textbox', { name: 'Organisatiecode' }).fill(loginCode);
  await page.getByRole('textbox', { name: 'Wachtwoord' }).fill('E2e-testwachtwoord-1');
  await page.getByRole('button', { name: 'Inloggen' }).click();
  await expect(page.getByRole('navigation', { name: 'Hoofdmenu', exact: true })).toBeVisible();
}

test('een videoblok toont een eerdere upload één keer, en alles kan met het toetsenbord', async ({ browser }) => {
  test.setTimeout(120_000);
  const org = await t.organisation({ name: uniqueName('E2E-026-hist-blok') });
  const { name: courseName } = await createCourse(await t.login(org.loginCode), { name: uniqueName('026 cursus') });
  const page = await t.pageAs(browser, org.loginCode);
  await page.goto('/videos');
  const circle = page.locator('[data-test="circle"]');
  const panel = page.locator('[data-test="panel"]');
  await page.locator('[data-test="file-input"]').setInputFiles(['valid-512x256.mp4', 'valid-silent-1024x512.mp4'].map(videoFixture));
  await uploadSteps(page, [{ name: 'Een' }, { name: 'Twee' }]);
  await expect(panel.getByText(ADDED)).toHaveCount(2, { timeout: 30_000 });
  await expect(panel).toBeHidden({ timeout: 10_000 });

  // Alleen het toetsenbord: openen, een regel weghalen en het venster sluiten.
  await circle.focus();
  await page.keyboard.press('Enter');
  await expect(panel).toBeVisible();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Enter');
  await expect(panel.locator('[data-test="upload-row"]')).toHaveCount(1);
  await page.locator('[data-test="close-panel"]').focus();
  await page.keyboard.press('Enter');
  await expect(panel).toBeHidden();
  await expect(circle).toBeFocused();

  // Naar de editor zonder te verversen.
  await page.getByRole('navigation', { name: 'Hoofdmenu', exact: true }).getByRole('link', { name: 'Cursusbibliotheek' }).click();
  await page.getByRole('link', { name: `${courseName} openen` }).click();
  const editor = await openStep(page, 'Kies een video');
  for (const name of ['Een', 'Twee']) {
    await expect(editor.locator('[data-test="video-option"] .name').getByText(name, { exact: true })).toHaveCount(1);
  }
  await expect(editor.locator('[data-test="upload-row"]')).toHaveCount(0);
});
