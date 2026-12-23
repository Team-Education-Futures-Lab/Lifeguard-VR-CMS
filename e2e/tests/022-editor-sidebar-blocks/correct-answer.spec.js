import { test, expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { createTracker } from '../../helpers/org-api.js';
import { createCourse, draftSteps, openCourse, openStep, saveCourse } from '../../helpers/course.js';

// Spec 022 US1: zien en kiezen welk antwoord goed is, in de sidebar en op het canvas.

const t = createTracker();
test.afterEach(() => t.cleanup());

async function openExample(browser, tag, change = (steps) => steps) {
  const org = await t.organisation({ name: uniqueName(`E2E-022-${tag}`) });
  const api = await t.login(org.loginCode);
  const created = await createCourse(api, { name: uniqueName(`022 ${tag} cursus`) });
  const course = await saveCourse(api, created, change(draftSteps(created)));
  const page = await t.pageAs(browser, org.loginCode);
  await openCourse(page, course.id);
  return { api, course, page };
}
const canvasAnswers = (page) => page.locator('.vue-flow__node-question .answers li');
async function save(page) {
  await page.locator('[data-test="save"]').click();
  await expect(page.locator('[data-test="save"]')).toHaveText('Opgeslagen');
}

test('een ander goed antwoord is meteen in sidebar en canvas te zien, en na herladen nog', async ({ browser }) => {
  const { page } = await openExample(browser, 'goed');
  const panel = await openStep(page, 'Wat doe je?');
  const rows = panel.locator('[data-test="answer-row"]');
  await expect(rows.nth(0)).toHaveAttribute('data-correct', 'true');

  await panel.getByRole('radio', { name: 'Antwoord B is goed' }).click();
  await expect(rows.nth(1)).toHaveAttribute('data-correct', 'true');
  await expect(rows.nth(0)).toHaveAttribute('data-correct', 'false');
  await expect(canvasAnswers(page).nth(1)).toHaveAttribute('data-correct', 'true');
  await expect(canvasAnswers(page).nth(0)).toHaveAttribute('data-correct', 'false');

  await save(page);
  await page.reload();
  await expect(canvasAnswers(page).nth(1)).toHaveAttribute('data-correct', 'true');
});

test('kiezen kan met alleen het toetsenbord', async ({ browser }) => {
  const { page } = await openExample(browser, 'toets');
  const panel = await openStep(page, 'Wat doe je?');
  await panel.locator('[data-test="question"]').focus();
  await page.keyboard.press('Tab');
  await expect(panel.getByRole('radio', { name: 'Antwoord A is goed' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(panel.getByRole('radio', { name: 'Antwoord B is goed' })).toBeChecked();
  await expect(canvasAnswers(page).nth(1)).toHaveAttribute('data-correct', 'true');
});

test('opgeslagen feedback blijft bewaard na wijzigen en opslaan', async ({ browser }) => {
  const feedback = 'Eerst een hulpmiddel gooien, dan pas zelf erin.';
  const { api, course, page } = await openExample(browser, 'feedback', (steps) =>
    steps.map((s) => (s.stepType === 'question' ? { ...s, feedback } : s)));
  const panel = await openStep(page, 'Wat doe je?');
  await expect(panel.locator('[data-test="feedback"]')).toHaveCount(0);
  await panel.getByRole('radio', { name: 'Antwoord B is goed' }).click();
  await save(page);

  const saved = await (await api.get(`/api/organisation/courses/${course.id}`)).json();
  const question = saved.steps.find((s) => s.stepType === 'question');
  expect(question.feedback).toBe(feedback);
  expect(question.answers.map((a) => a.isCorrect)).toEqual([false, true]);
});
