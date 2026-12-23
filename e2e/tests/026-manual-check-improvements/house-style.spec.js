import { test, expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { createTracker } from '../../helpers/org-api.js';
import { boxes, fitsIn } from './helpers.js';

// Spec 026, US6: kleuren en logo terugzetten, zonder dat er iets verspringt.

const t = createTracker();
test.afterEach(() => t.cleanup());

const svg = (width, height) => ({
  name: 'logo.svg',
  mimeType: 'image/svg+xml',
  buffer: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#c00"/></svg>`),
});
const PARTS = [
  '.page h1', 'section:nth-of-type(1)', 'section:nth-of-type(2)', '[data-test="colour-text"]', '[data-test="logo-text"]', '#c-primary', '#c-primary-hex',
  '#c-secondary', '#c-secondary-hex', 'section .btn-primary', '[data-test="reset-colours"]', '.logo-row', '.logo-row .btn', '[data-test="reset-logo"]',
];

for (const width of [1366, 375]) {
  test(`kleuren en logo terugzetten, en niets verspringt (${width} px)`, async ({ browser }) => {
    const org = await t.organisation({ name: uniqueName(`E2E-026-stijl-${width}`) });
    const api = await t.login(org.loginCode);
    const style = async () => (await api.get('/api/organisation/style')).json();
    const page = await t.pageAs(browser, org.loginCode);
    await page.setViewportSize({ width, height: 760 });
    await page.goto('/settings/style');

    const resetColours = page.locator('[data-test="reset-colours"]');
    const resetLogo = page.locator('[data-test="reset-logo"]');
    const primary = page.locator('#c-primary-hex');
    const save = page.getByRole('button', { name: 'Kleuren opslaan' });
    const logo = page.locator('.logo-row img');
    const says = (text) => expect(page.getByText(text, { exact: true }).last()).toBeVisible();
    await expect(resetColours).toBeDisabled();
    await expect(resetLogo).toBeDisabled();
    await expect(logo).toHaveJSProperty('complete', true);
    const start = await boxes(page, PARTS);
    const still = async () => expect(await boxes(page, PARTS)).toEqual(start);

    // De knop staat helemaal rechts in de rij van het logo.
    const [row, button] = [start['.logo-row'], start['[data-test="reset-logo"]']];
    expect(Math.abs(row[0] + row[2] - (button[0] + button[2]))).toBeLessThan(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    // Kleuren: kiezen, een ongeldige code, opslaan.
    await primary.fill('#12');
    await still();
    await save.click();
    await expect(page.locator('[data-test="colour-text"]').getByRole('alert')).toBeVisible();
    expect(await fitsIn(page.locator('[data-test="colour-text"]'))).toBe(true);
    await still();
    await primary.fill('#112233');
    await page.locator('#c-secondary-hex').fill('#445566');
    await save.click();
    await says('Kleuren opgeslagen');
    await still();

    // Logo: breed, smal en geweigerd. Kleuren die nog niet bewaard zijn, blijven staan.
    const primaryBefore = '#ABCDEF';
    await primary.fill(primaryBefore);
    for (const file of [svg(600, 40), svg(20, 200)]) {
      const old = await logo.getAttribute('src');
      await page.locator('#logo-file').setInputFiles(file);
      await expect(logo).not.toHaveAttribute('src', old);
      await expect(logo).toHaveJSProperty('complete', true);
      await still();
    }
    await page.locator('#logo-file').setInputFiles({ name: 'nep.png', mimeType: 'image/png', buffer: Buffer.from('geen afbeelding') });
    await expect(page.locator('[data-test="logo-text"]').getByRole('alert')).toBeVisible();
    expect(await fitsIn(page.locator('[data-test="logo-text"]'))).toBe(true);
    await still();
    await expect(primary).toHaveValue(primaryBefore);

    // Met het toetsenbord terug: alleen de kleuren.
    await resetColours.focus();
    await page.keyboard.press('Enter');
    await says('Standaardkleuren hersteld');
    await expect(resetColours).toBeDisabled();
    await still();
    expect(await style()).toMatchObject({ primaryColour: { isDefault: true }, secondaryColour: { isDefault: true }, logo: { isDefault: false } });

    // En alleen het logo.
    await primary.fill('#112233');
    await save.click();
    await expect.poll(async () => (await style()).primaryColour.value).toBe('#112233');
    await expect(resetLogo).toBeEnabled(); // tijdens het bewaren staan alle knoppen uit
    await resetLogo.focus();
    await page.keyboard.press('Enter');
    await says('NRZ-logo hersteld');
    await expect(resetLogo).toBeDisabled();
    await still();
    expect(await style()).toMatchObject({ primaryColour: { value: '#112233', isDefault: false }, logo: { isDefault: true } });
  });
}
