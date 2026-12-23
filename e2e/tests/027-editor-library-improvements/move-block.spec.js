import { test, expect } from '@playwright/test';
import { createCompleteCourse, expectPublishState, openCourse, publishCourse, saveInEditor } from '../../helpers/course.js';
import { createTracker } from '../../helpers/org-api.js';

// Spec 027, US2 (controle 5.21): alleen een blok verplaatsen vraagt niet om bijwerken, wel om opslaan.

const t = createTracker();
test.afterEach(() => t.cleanup());

test('een blok verplaatsen verandert de publiceerknop niet', async ({ browser }) => {
  test.setTimeout(120_000);
  const { api, page, course } = await createCompleteCourse(t, browser, '027-US2');
  await publishCourse(api, course.id);
  await openCourse(page, course.id);
  await expectPublishState(page, 'current');
  const save = page.locator('[data-test="save"]');
  const question = page.locator('[data-test="block"]').filter({ hasText: 'Wat doe je?' });
  const stored = async () => {
    const doc = await (await api.get(`/api/organisation/courses/${course.id}`)).json();
    return doc.steps.find((s) => s.stepType === 'question');
  };
  const drag = async () => {
    const box = await question.boundingBox();
    await page.mouse.move(box.x + 60, box.y + 14);
    await page.mouse.down();
    await page.mouse.move(box.x + 20, box.y + 70, { steps: 8 });
    await page.mouse.up();
  };
  await expect(save).toBeDisabled();
  await page.waitForTimeout(400); // het beginbeeld van het canvas staat stil

  // Verplaatsen en ongedaan maken.
  await drag();
  await expect(save).toBeEnabled();
  await expectPublishState(page, 'current');
  await page.keyboard.press('Control+z');
  await expect(save).toBeDisabled();

  // Weggaan met alleen een verplaatsing: de vraag van altijd.
  await drag();
  await expect(save).toBeEnabled();
  await page.locator('[data-test="back"]').click();
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await page.keyboard.press('Escape');

  // Opslaan en herladen.
  const before = await stored();
  await saveInEditor(page);
  await expectPublishState(page, 'current');
  const after = await stored();
  expect([after.positionX, after.positionY]).not.toEqual([before.positionX, before.positionY]);
  await page.reload();
  await expectPublishState(page, 'current');

  // "Canvas ordenen" telt ook niet mee; een andere vraag wel.
  await page.locator('[data-test="tidy"]').click();
  await expect(page.getByText('Canvas geordend')).toBeVisible();
  await expectPublishState(page, 'current');
  await question.click();
  await page.getByRole('complementary').locator('[data-test="question"]').fill('Wat doe je als eerste?');
  await expectPublishState(page, 'outdated');
});
