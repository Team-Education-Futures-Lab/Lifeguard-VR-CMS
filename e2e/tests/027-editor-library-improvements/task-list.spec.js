import { test, expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { createCourse, openCourse, openStep, saveCourse, saveInEditor } from '../../helpers/course.js';
import { createTracker } from '../../helpers/org-api.js';

// Spec 027, US1: de takenlijst in de zijbalk staat vast zolang een blok open is (SC-001, SC-002).

const t = createTracker();
test.afterEach(() => t.cleanup());

const VIDEO = { key: 'v', stepType: 'video', isStart: false, positionX: 400, positionY: 0, videoId: null, nextStepKey: null };
const EMPTY_QUESTION = {
  key: 'q', stepType: 'question', isStart: true, positionX: 0, positionY: 0, questionText: '', feedback: null,
  answers: [0, 1, 2, 3].map((i) => ({ answerText: '', isCorrect: i === 0, nextStepKey: null })),
};

/** Opent de editor met deze onderdelen; zonder onderdelen is de cursus leeg. */
async function openEditor(browser, steps) {
  const org = await t.organisation({ name: uniqueName('E2E-027-taken') });
  const api = await t.login(org.loginCode);
  let course = await createCourse(api, { name: uniqueName('Taken'), empty: true });
  if (steps) course = await saveCourse(api, course, steps);
  const page = await t.pageAs(browser, org.loginCode);
  await openCourse(page, course.id);
  return page;
}

/** De plek van alles onder de takenlijst. */
const places = (page) =>
  page.locator('aside.panel').evaluate((panel) =>
    [...panel.querySelectorAll('[data-test="start"], [data-test="question"], [data-test="answer"], [data-test="target"], [data-test="remove-step"]')].map((el) => {
      const { x, y } = el.getBoundingClientRect();
      return [x + panel.scrollLeft, y + panel.scrollTop];
    }),
  );
const tasks = (page, done) => page.locator(`[data-test="step-task"][data-done="${done}"]`);

test('taken oplossen verschuift niets; na opnieuw openen staan er alleen open taken', async ({ browser }) => {
  const page = await openEditor(browser, [EMPTY_QUESTION, VIDEO]);
  const panel = await openStep(page, 'Nieuwe vraag');
  await expect(tasks(page, false)).toHaveCount(5);
  const before = await places(page);
  const same = async () => expect(await places(page)).toEqual(before);

  await panel.locator('[data-test="question"]').fill('Wat doe je?');
  await expect(tasks(page, true)).toHaveCount(1);
  await same();
  for (let i = 0; i < 4; i++) {
    await panel.locator('[data-test="answer"]').nth(i).fill(`Keuze ${i + 1}`);
    await expect(tasks(page, true)).toHaveCount(i + 2);
    await same();
  }

  // Het probleem komt terug: het vinkje gaat weg, op dezelfde regel.
  await panel.locator('[data-test="answer"]').nth(1).fill('');
  await expect(tasks(page, false)).toHaveText(['Antwoord B is leeg']);
  await same();

  // Opslaan: de open taak wordt rood, de rest blijft staan.
  await saveInEditor(page);
  await expect(tasks(page, false)).toHaveClass(/flagged/);
  await expect(tasks(page, true)).toHaveCount(4);
  await same();

  // Een ander blok en terug.
  await openStep(page, 'Kies een video');
  await openStep(page, 'Wat doe je?');
  await expect(page.locator('[data-test="step-task"]')).toHaveText(['Antwoord B is leeg']);
});

test('een nieuw blok voor het eerst opslaan verschuift niets', async ({ browser }) => {
  const page = await openEditor(browser);
  await page.locator('[data-test="add-question"]').click();
  const panel = page.locator('aside.panel');
  const count = await page.locator('[data-test="step-task"]').count();
  expect(count).toBeGreaterThan(0);
  await panel.locator('[data-test="question"]').fill('Wat doe je?');
  await expect(tasks(page, true)).toHaveCount(1);
  const before = await places(page);
  await saveInEditor(page);
  await expect(page.locator('[data-test="step-task"]')).toHaveCount(count);
  await expect(tasks(page, true)).toHaveCount(1);
  expect(await places(page)).toEqual(before);
});

test('een geweigerde publicatie en een taak uit de bovenbalk vernieuwen de lijst', async ({ browser }) => {
  const page = await openEditor(browser, [EMPTY_QUESTION]);
  const panel = await openStep(page, 'Nieuwe vraag');
  await panel.locator('[data-test="question"]').fill('Wat doe je?');
  await expect(tasks(page, true)).toHaveCount(1);

  await page.locator('[data-test="publish"]').click();
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await expect(tasks(page, true)).toHaveCount(0);
  await expect(tasks(page, false)).toHaveCount(4);
  await page.keyboard.press('Escape');

  await panel.locator('[data-test="answer"]').nth(0).fill('Ingrijpen');
  await expect(tasks(page, true)).toHaveCount(1);
  await page.locator('[data-test="todo"]').click();
  await page.locator('[data-test="todo-item"]').filter({ hasText: 'Antwoord C is leeg' }).click();
  await expect(page.locator('[data-test="step-task"]')).toHaveText(['Antwoord B is leeg', 'Antwoord C is leeg', 'Antwoord D is leeg']);
});
