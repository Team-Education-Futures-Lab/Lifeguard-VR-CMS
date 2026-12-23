import { test, expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { createTracker } from '../../helpers/org-api.js';
import { chooseTarget, createCourse, draftSteps, openCourse, openStep, saveCourse } from '../../helpers/course.js';

// Spec 022 US3: het menu "Gaat naar" en "Daarna" in de sidebar.

const t = createTracker();
test.afterEach(() => t.cleanup());

const LONG = 'Wat doe je als er bij het speeleiland in het recreatiebad iemand onder water verdwijnt en niet meer bovenkomt?';

/** Het voorbeeld van een nieuwe cursus, met een tweede vraag met een lange naam en vier antwoorden op de startvraag. */
async function openExample(browser, tag) {
  const org = await t.organisation({ name: uniqueName(`E2E-022-${tag}`) });
  const api = await t.login(org.loginCode);
  const created = await createCourse(api, { name: uniqueName(`022 ${tag} cursus`) });
  const steps = draftSteps(created).map((s) => {
    if (s.stepType !== 'question') return s;
    const extra = ['C', 'D'].map((x) => ({ answerText: `Antwoord ${x}`, isCorrect: false, nextStepKey: null }));
    return { ...s, answers: [...s.answers, ...extra] };
  });
  steps.push({
    key: 'lang', stepType: 'question', isStart: false, positionX: 700, positionY: 0, questionText: LONG, feedback: null,
    answers: [{ answerText: 'Ja', isCorrect: true, nextStepKey: null }, { answerText: 'Nee', isCorrect: false, nextStepKey: null }],
  });
  const course = await saveCourse(api, created, steps);
  const page = await t.pageAs(browser, org.loginCode);
  await openCourse(page, course.id);
  const id = (test) => course.steps.find(test).id;
  return { page, start: id((s) => s.isStart), long: id((s) => s.questionText === LONG) };
}
const edge = (page, from, to) => page.getByRole('img', { name: `Edge from s${from} to s${to}` });

test('verbinden en "Geen volgend onderdeel" zijn meteen op het canvas te zien', async ({ browser }) => {
  const { page, start, long } = await openExample(browser, 'gaat');
  const panel = await openStep(page, 'Wat doe je?');
  await chooseTarget(panel, 'C', LONG);
  await expect(edge(page, start, long)).toHaveCount(1);
  await chooseTarget(panel, 'C', 'Geen volgend onderdeel');
  await expect(edge(page, start, long)).toHaveCount(0);
});

test('regels zijn groot genoeg en een lange naam wordt afgekapt, met de volledige naam als tooltip', async ({ browser }) => {
  const { page } = await openExample(browser, 'lang');
  const panel = await openStep(page, 'Wat doe je?');
  const button = panel.locator('[data-test="target"]').first();
  expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(40);
  await button.click();
  const list = panel.getByRole('listbox');
  expect((await list.boundingBox()).height).toBeLessThanOrEqual(320);
  const options = list.getByRole('option');
  await expect(options).toHaveCount(5); // geen onderdeel, twee vragen en twee video's
  for (const option of await options.all()) expect((await option.boundingBox()).height).toBeGreaterThanOrEqual(40);

  const long = page.getByRole('option', { name: `Vraagblok: ${LONG}` });
  await expect(long).toHaveAttribute('title', LONG);
  // Het blok zelf staat onderaan, met uitleg (spec 027).
  await expect(options.last()).toHaveText('Wat doe je?');
  await expect(options.last()).toHaveAttribute('title', 'Dit is hetzelfde blok');
  await expect(options.last()).toHaveAccessibleName('Vraagblok: Wat doe je?. Dit is hetzelfde blok');
  const cut = await long.locator('.name').evaluate((el) => ({ cut: el.scrollWidth > el.clientWidth, dots: getComputedStyle(el).textOverflow }));
  expect(cut).toEqual({ cut: true, dots: 'ellipsis' });
});

test('het menu bij het onderste antwoord is op 1024 px helemaal te bereiken', async ({ browser }) => {
  const { page, start, long } = await openExample(browser, 'smal');
  await page.setViewportSize({ width: 1024, height: 700 });
  const panel = await openStep(page, 'Wat doe je?');
  await panel.locator('[data-test="target"]').nth(3).click();
  const last = panel.getByRole('option').last();
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport({ ratio: 1 });
  // Niets valt buiten de sidebar.
  expect(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.getByRole('option', { name: `Vraagblok: ${LONG}` }).click();
  await expect(edge(page, start, long)).toHaveCount(1);
});

test('alles kan met het toetsenbord, en de focus is te zien', async ({ browser }) => {
  const { page, start, long } = await openExample(browser, 'toets');
  const panel = await openStep(page, 'Wat doe je?');
  const button = panel.locator('[data-test="target"]').nth(2);
  await panel.locator('[data-test="answer"]').nth(2).focus();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab'); // langs "Antwoord C verwijderen"
  await expect(button).toBeFocused();

  await page.keyboard.press('Enter');
  await expect(page.getByRole('option', { name: 'Geen volgend onderdeel' })).toBeFocused();
  await page.keyboard.type('Wat doe je a');
  const option = page.getByRole('option', { name: `Vraagblok: ${LONG}` });
  await expect(option).toBeFocused();
  expect(await option.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');

  await page.keyboard.press('Escape');
  await expect(button).toBeFocused();
  await expect(panel).toBeVisible();
  await expect(edge(page, start, long)).toHaveCount(0);

  await page.keyboard.press('Space');
  await page.keyboard.press('End');
  await page.keyboard.press('Home');
  await page.keyboard.type('Wat doe je a');
  await page.keyboard.press('Enter');
  await expect(edge(page, start, long)).toHaveCount(1);
  await expect(button).toBeFocused();
});
