import { test, expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { createTracker } from '../../helpers/org-api.js';
import { createCourse, openCourse } from '../../helpers/course.js';

// Spec 025 US2: een nieuwe cursus begint leeg, met een hint op het canvas (contracts/ui.md § 3).

const t = createTracker();
test.afterEach(() => t.cleanup());

const hintOf = (page) => page.locator('[data-test="canvas-hint"]');
const blocksOf = (page) => page.locator('[data-test="block"]');

test('een nieuwe cursus is leeg; de hint verdwijnt en komt terug', async ({ browser }) => {
  const org = await t.organisation({ name: uniqueName('E2E-025-leeg') });
  const page = await t.pageAs(browser, org.loginCode);
  await page.goto('/courses');
  await page.locator('[data-test="new-course"]').click();
  const dialog = page.getByRole('dialog');
  await dialog.locator('[data-test="course-name"]').fill(uniqueName('025 lege cursus'));
  await dialog.locator('[data-test="course-description"]').fill('Beschrijving');
  await dialog.getByRole('button', { name: 'Aanmaken' }).click();

  await expect(hintOf(page)).toHaveText('Begin met + Videoblok of + Vraagblok');
  await expect(blocksOf(page)).toHaveCount(0);

  await page.locator('[data-test="hint-add-video"]').click();
  await expect(hintOf(page)).toHaveCount(0);
  await expect(blocksOf(page).locator('[data-test="badges"]')).toContainText('Start');
  const save = page.locator('[data-test="save"]');
  await save.click();
  await expect(save).toHaveText('Opgeslagen');
  await page.reload();
  await expect(blocksOf(page)).toHaveCount(1);
  await expect(hintOf(page)).toHaveCount(0);

  await blocksOf(page).click();
  await page.keyboard.press('Delete');
  await expect(hintOf(page)).toBeVisible();
  await page.getByRole('button', { name: 'Ongedaan maken' }).first().click();
  await expect(blocksOf(page)).toHaveCount(1);
  await expect(hintOf(page)).toHaveCount(0);
});

test('de hint ligt op het canvas en niet over de knoppen', async ({ browser }) => {
  const org = await t.organisation({ name: uniqueName('E2E-025-hint') });
  const course = await createCourse(await t.login(org.loginCode), { name: uniqueName('025 hint'), empty: true });
  const page = await t.pageAs(browser, org.loginCode);
  await openCourse(page, course.id);
  for (const size of [{ width: 1366, height: 650 }, { width: 375, height: 667 }]) {
    await page.setViewportSize(size);
    const text = await hintOf(page).locator('span').boundingBox();
    const canvas = await page.locator('.canvas').boundingBox();
    const tools = await page.locator('.tools.left').boundingBox();
    expect(text.x).toBeGreaterThanOrEqual(canvas.x);
    expect(text.x + text.width).toBeLessThanOrEqual(canvas.x + canvas.width);
    expect(text.y).toBeGreaterThanOrEqual(canvas.y);
    expect(text.y + text.height).toBeLessThanOrEqual(tools.y);
  }
});

test('een cursus met blokken houdt zijn inhoud en heeft geen hint', async ({ browser }) => {
  const org = await t.organisation({ name: uniqueName('E2E-025-vol') });
  const course = await createCourse(await t.login(org.loginCode), { name: uniqueName('025 voorbeeld') });
  const page = await t.pageAs(browser, org.loginCode);
  await openCourse(page, course.id);
  await expect(blocksOf(page)).toHaveCount(3);
  await expect(hintOf(page)).toHaveCount(0);
});
