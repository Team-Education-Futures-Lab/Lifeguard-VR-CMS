import { test, expect } from '@playwright/test';
import { createTracker } from '../../helpers/org-api.js';
import { uniqueName } from '../../helpers/admin.js';
import { createCourse, draftSteps, openCourse, saveCourse } from '../../helpers/course.js';
import { addReference, copyTakenOverCourse } from '../../helpers/references.js';
import { libraryCard } from '../../helpers/sharing.js';
import { sharedWithB } from '../024-course-library-cards/helpers.js';

// Spec 027, FR-044: alles wat deze spec verandert, werkt met alleen het toetsenbord.

const t = createTracker();
test.afterEach(() => t.cleanup());

/** Drukt op Tab tot `locator` de focus heeft. */
async function tabTo(page, locator, max = 60) {
  for (let i = 0; i < max; i++) {
    if (await locator.evaluate((el) => el === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  await expect(locator).toBeFocused();
}

test('de editor: takenlijst, "Gaat naar", titelmenu en beschikbaarheid', async ({ browser }) => {
  test.setTimeout(90_000);
  const org = await t.organisation({ name: uniqueName('E2E-027-toets') });
  const api = await t.login(org.loginCode);
  const created = await createCourse(api, { name: uniqueName('027 toetsenbord') });
  const course = await saveCourse(api, created, draftSteps(created).map((s) =>
    s.stepType === 'question' ? { ...s, answers: s.answers.map((a, i) => (i ? a : { ...a, answerText: '' })) } : s));
  const page = await t.pageAs(browser, org.loginCode);
  await openCourse(page, course.id);

  // Een taak uit de bovenbalk opent het blok; oplossen geeft een vinkje.
  await tabTo(page, page.locator('[data-test="todo"]'));
  await page.keyboard.press('Enter');
  await tabTo(page, page.locator('[data-test="todo-item"]').filter({ hasText: 'Antwoord A is leeg' }));
  await page.keyboard.press('Enter');
  const task = page.locator('[data-test="step-task"]');
  await expect(task).toHaveText(['Antwoord A is leeg']);
  await tabTo(page, page.locator('[data-test="answer"]').first());
  await page.keyboard.type('Ik grijp in');
  await expect(task).toHaveAttribute('data-done', 'true');

  // "Gaat naar": End gaat naar het eigen blok, onderaan.
  const target = page.locator('[data-test="target"]').first();
  await tabTo(page, target);
  await page.keyboard.press('Enter');
  await page.keyboard.press('End');
  await expect(page.getByRole('option', { name: /Dit is hetzelfde blok$/ })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(target).toBeFocused();
  await expect(target).toHaveAccessibleName(/: Vraagblok: Wat doe je\?$/);

  // Het titelmenu, en de beschikbaarheid in de bovenbalk.
  const title = page.locator('[data-test="course-menu"]');
  await tabTo(page, title);
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-test="settings-name"]')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(title).toBeFocused();
  const availability = page.locator('[data-test="availability-button"]');
  await tabTo(page, availability);
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowUp'); // van Privé naar Publiek
  await page.keyboard.press('Enter');
  await expect(availability).toHaveText('Publiek');
  await expect(availability).toBeFocused();
});

test('de bibliotheek: filteren op een organisatie en opnieuw overnemen', async ({ browser }) => {
  test.setTimeout(90_000);
  const { shared, b, api } = await sharedWithB(t, browser, '027-toets');
  await addReference(api, shared.course.id);
  const page = await t.pageAs(browser, b.loginCode);
  await copyTakenOverCourse(page, shared.course.name);
  await page.goto('/course-library?tab=discover');
  const card = libraryCard(page, shared.course.name);
  await expect(card.locator('[data-test="has-copy-label"]')).toBeVisible();

  const filter = card.getByRole('button', { name: `Gedeeld door ${shared.org.name}. Alleen cursussen van deze organisatie tonen.` });
  await tabTo(page, filter);
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-test="library-course"]')).toHaveCount(1);

  await tabTo(page, card.locator('button.cc-main'));
  await page.keyboard.press('Enter');
  const button = page.locator('[data-test="add-course"]');
  await tabTo(page, button);
  await page.keyboard.press('Enter');
  await expect(button).toHaveAttribute('data-state', 'done');
  await expect(button).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(card.locator('[data-test="already-taken-over"]')).toBeVisible();
});
