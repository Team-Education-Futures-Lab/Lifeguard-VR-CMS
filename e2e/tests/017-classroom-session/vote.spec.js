// Spec 017 US1: klassikaal stemmen op een vraag (quickstart Q1–Q9, Q11).
import { expect, test } from '@playwright/test';
import { createTracker } from '../../helpers/org-api.js';
import { createCompleteCourse, publishCourse } from '../../helpers/course.js';
import { BASE_URL } from '../../helpers/base-url.js';
import { fakeQuest } from './helpers.js';

const t = createTracker();
test.afterEach(() => t.cleanup());

/** Een telefoon: een eigen browsercontext zonder CMS-sessie en zonder de CMS-header uit de config (die zou de
 * eigen header van de telefoonpagina overschrijven). */
async function phoneAt(browser, code) {
  const context = await browser.newContext({ baseURL: BASE_URL, ignoreHTTPSErrors: true, storageState: { cookies: [], origins: [] }, extraHTTPHeaders: {} });
  const page = await context.newPage();
  await page.goto(`/join/${code}`);
  return { context, page };
}

test('de klas stemt, de uitslag gaat naar alle schermen en de Quest', async ({ browser }) => {
  test.setTimeout(120000);
  const { org, api, page, course } = await createCompleteCourse(t, browser, '017-vote');
  const courseId = course.id;
  const published = await publishCourse(api, courseId);
  const quest = await fakeQuest({ linkCode: org.questLinkCode, courseId, versionNumber: published.publication.versionNumber });
  const [question] = await quest.questions();

  const session = await quest.start();
  expect(session.status).toBe('lobby');

  // De docent opent "Klassikale les" en komt direct op het schoolscherm.
  await page.goto('/classroom');
  await expect(page).toHaveURL(new RegExp(`/classroom/${session.id}$`));
  await expect(page.locator('[data-test="code"]')).toHaveText(`${session.code.slice(0, 3)} ${session.code.slice(3)}`);

  const phones = [await phoneAt(browser, session.code), await phoneAt(browser, session.code)];
  for (const { page: p } of phones) await expect(p.getByText('Je doet mee!')).toBeVisible();
  await expect(page.locator('[data-test="lobby"]')).toContainText('2 meespelers doen mee');

  await page.locator('[data-test="start"]').click();
  await expect.poll(async () => (await quest.state()).status).toBe('started');

  await quest.openQuestion(question.id);
  await expect(page.locator('[data-test="voted"]')).toHaveText('0 van 2 hebben gestemd');
  for (const { page: p } of phones) await expect(p.locator('[data-test="answer-button"]')).toHaveCount(question.answers.length);

  await phones[0].page.locator('[data-test="answer-button"]').nth(0).click();
  await expect(phones[0].page.getByText('Je stem is ontvangen')).toBeVisible();
  await phones[1].page.locator('[data-test="answer-button"]').nth(1).click();
  await expect(page.locator('[data-test="voted"]')).toHaveText('Iedereen heeft gestemd');

  // Een tweede keuze kan niet: de andere knoppen zijn uitgeschakeld.
  await expect(phones[0].page.locator('[data-test="answer-button"]').nth(1)).toBeDisabled();

  await page.locator('[data-test="close"]').click();
  await expect(page.locator('[data-test="result"]').first()).toHaveText('50% · 1 stem');
  await expect(phones[0].page.locator('[data-test="result-row"]').first()).toContainText('50%');
  const closed = await quest.state();
  expect(closed.question.phase).toBe('closed');
  expect(closed.question.results.map((r) => r.percent)).toEqual([50, 50]);

  await quest.answer(question.answers[0].id);
  await expect(page.locator('[data-test="player-choice"]')).toHaveText('Gekozen door de speler');
  await expect(page.locator('[data-test="correct"]').first()).toBeVisible();
  await expect(phones[0].page.locator('[data-test="player"]')).toHaveText('De speler koos A');

  await quest.end();
  await quest.dispose();
  for (const { context } of phones) await context.close();
});
