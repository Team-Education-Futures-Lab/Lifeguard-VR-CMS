import { test, expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { createTracker } from '../../helpers/org-api.js';
import { createCourse, expectPublishState, openCourse } from '../../helpers/course.js';

// Spec 020, US1 (FR-006 t/m FR-008): "Opslaan" is altijd groen, ook bij een rode huisstijl.

const t = createTracker();
test.afterEach(() => t.cleanup());

/** De kleur als [r, g, b] zoals de browser hem tekent, ook als de CSS color-mix gebruikt. */
const background = (locator) =>
  locator.evaluate((el) => {
    const context = document.createElement('canvas').getContext('2d');
    context.fillStyle = getComputedStyle(el).backgroundColor;
    context.fillRect(0, 0, 1, 1);
    return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3);
  });

async function expectGreen(locator, label) {
  // De overgang van kleur (hover) mag even duren.
  await expect.poll(async () => {
    const [r, g, b] = await background(locator);
    return g > r && g > b;
  }, label).toBe(true);
}

test('US1: de opslaanknop is groen bij een rode huisstijl', async ({ browser }) => {
  const org = await t.organisation({ name: uniqueName('E2E-020-US1') });
  const api = await t.login(org.loginCode);
  expect((await api.put('/api/organisation/style', { data: { primaryColour: '#c00000' } })).ok()).toBe(true);
  const course = await createCourse(api, { name: uniqueName('US1-020 cursus') });
  const page = await t.pageAs(browser, org.loginCode);
  await openCourse(page, course.id);
  const save = page.locator('[data-test="save"]');

  await expect(save).toHaveText('Opgeslagen');
  await expect(save).toBeDisabled();
  await expectGreen(save, 'niets op te slaan');

  await page.getByRole('button', { name: 'Vraagblok', exact: true }).click();
  await expect(save).toHaveText('Opslaan');
  await expectGreen(save, 'met wijzigingen');

  // Publiceren kan ook zonder eerst op te slaan (spec 021 FR-006).
  await expectPublishState(page, 'off');
  await expect(page.locator('[data-test="publish"]')).toBeEnabled();

  await save.click();
  await expect(page.locator('[data-test="saved-flash"]')).toContainText('Opgeslagen, nog');
  await expect(save).toHaveText('Opgeslagen');
  await expectGreen(save, 'na opslaan');
  await expect(page.locator('header.bar')).not.toContainText('als concept');
});
