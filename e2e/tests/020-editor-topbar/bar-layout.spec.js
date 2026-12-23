import { test, expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { createTracker } from '../../helpers/org-api.js';
import { createCompleteCourse, openCourse } from '../../helpers/course.js';
import { BASELINE_HEIGHTS, LONG_NAME, SHORT_NAME, WIDTHS, expectSameBar, measureBar, publishWithChanges, renameCourse } from './helpers.js';

// Spec 020, US4 (FR-001 t/m FR-005, SC-004, SC-005): de topbar wordt niet hoger dan voorheen, en niets verschuift
// bij opslaan, een ander aantal open punten of een andere beschikbaarheid.

const t = createTracker();
test.afterEach(() => t.cleanup());

test('US4: niet hoger dan voorheen', async ({ browser }) => {
  test.setTimeout(180_000);
  const { api, page, course } = await createCompleteCourse(t, browser, '020-US4-hoogte');
  async function check(label) {
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      await openCourse(page, course.id);
      const measured = await measureBar(page);
      expect.soft(measured.bar.h, `${label} bij ${width} px`).toBeLessThanOrEqual(BASELINE_HEIGHTS[label][width] + 1);
    }
  }
  await renameCourse(api, course, SHORT_NAME);
  await check('draftShort');
  await renameCourse(api, course, LONG_NAME);
  await check('draftLong');
  await publishWithChanges(api, course, LONG_NAME);
  await check('changedLong');
  await renameCourse(api, course, SHORT_NAME);
  await check('changedShort');
});

test('US4: niets verschuift bij publiceren', async ({ browser }) => {
  test.setTimeout(120_000);
  const { api, page, course } = await createCompleteCourse(t, browser, '020-US4-pub');
  const before = {};
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    await openCourse(page, course.id);
    before[width] = await measureBar(page);
  }
  await publishWithChanges(api, course, course.name); // dezelfde titel: de knoppen staan er direct achter (spec 021)
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    await openCourse(page, course.id);
    expectSameBar(before[width], await measureBar(page), `${width} px`);
  }
});

test('US4: niets verschuift bij opslaan, open punten en beschikbaarheid', async ({ browser }) => {
  test.setTimeout(180_000);
  const { page, course } = await createCompleteCourse(t, browser, '020-US4-vast');
  // Een eigen ontvanger: organisaties van andere tests kunnen tussendoor verdwijnen.
  const receiver = uniqueName('E2E-020-US4-B');
  await t.organisation({ name: receiver });
  const save = page.locator('[data-test="save"]');
  const availability = page.locator('[data-test="availability-button"]');

  async function setAvailability(value, name) {
    await availability.click();
    await page.locator(`[data-test="pick-${value}"]`).click();
    if (value === 'selective') {
      await page.getByRole('checkbox', { name: receiver }).check();
      await page.locator('[data-test="availability-save"]').click();
    }
    await expect(availability).toHaveText(name);
  }

  for (const width of WIDTHS) {
    await test.step(`${width} px`, async () => {
      await page.setViewportSize({ width, height: 900 });
      await openCourse(page, course.id);
      await expect(page.locator('[data-test="complete"]')).toBeVisible();
      const before = await measureBar(page);

      await page.getByRole('button', { name: 'Vraagblok', exact: true }).click();
      await expect(page.locator('[data-test="todo"]')).toBeVisible();
      expectSameBar(before, await measureBar(page), 'open punten');
      await page.keyboard.press('Control+z');
      await expect(page.locator('[data-test="complete"]')).toBeVisible();

      await page.getByRole('button', { name: 'Vraagblok', exact: true }).click();
      await save.click();
      await expect(save).toHaveText('Opgeslagen');
      expectSameBar(before, await measureBar(page), 'na opslaan');
      await page.locator('[data-test="remove-step"]').click();
      await save.click();
      await expect(save).toHaveText('Opgeslagen');

      await setAvailability('public', 'Publiek');
      expectSameBar(before, await measureBar(page), 'Publiek');
      await setAvailability('selective', 'Selectief');
      expectSameBar(before, await measureBar(page), 'Selectief');
      await setAvailability('private', 'Privé');
      expectSameBar(before, await measureBar(page), 'Privé');
    });
  }
});
