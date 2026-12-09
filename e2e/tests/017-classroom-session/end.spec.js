// Spec 017 US2: eindoverzicht en afsluiten van de les (quickstart Q13, Q14).
import { expect, test } from '@playwright/test';
import { createTracker } from '../../helpers/org-api.js';
import { createCompleteCourse, publishCourse } from '../../helpers/course.js';
import { BASE_URL } from '../../helpers/base-url.js';
import { fakeQuest } from './helpers.js';

const t = createTracker();
test.afterEach(() => t.cleanup());

async function phoneAt(browser, path) {
  const context = await browser.newContext({ baseURL: BASE_URL, ignoreHTTPSErrors: true, storageState: { cookies: [], origins: [] }, extraHTTPHeaders: {} });
  const page = await context.newPage();
  await page.goto(path);
  return { context, page };
}

test('na drie vragen toont het schoolscherm het overzicht en is de les weg', async ({ browser }) => {
  test.setTimeout(120000);
  const { org, api, page, course } = await createCompleteCourse(t, browser, '017-end');
  const published = await publishCourse(api, course.id);
  const quest = await fakeQuest({ linkCode: org.questLinkCode, courseId: course.id, versionNumber: published.publication.versionNumber });
  const [question] = await quest.questions();
  const session = await quest.start();

  await page.goto(`/classroom/${session.id}`);
  const phone = await phoneAt(browser, `/join/${session.code}`);
  await expect(phone.page.getByText('Je doet mee!')).toBeVisible();
  await page.locator('[data-test="start"]').click();
  await expect.poll(async () => (await quest.state()).status).toBe('started');

  // Moment 1: de telefoon stemt A; moment 2: niemand stemt; moment 3: de speler kiest B.
  await quest.openQuestion(question.id);
  await phone.page.locator('[data-test="answer-button"]').first().click();
  await expect(phone.page.getByText('Je stem is ontvangen')).toBeVisible();
  await quest.answer(question.answers[0].id);
  await quest.openQuestion(question.id);
  await quest.answer(question.answers[0].id);
  await quest.openQuestion(question.id);
  await quest.answer(question.answers[1].id);

  await quest.end();
  const rows = page.locator('[data-test="summary-row"]');
  await expect(rows).toHaveCount(3);
  await expect(rows.nth(0)).toContainText('100%');
  await expect(rows.nth(1)).toContainText('–');
  await expect(rows.nth(2)).toContainText('B · fout');
  await expect(page.getByText('Dit overzicht wordt niet bewaard. Als je deze pagina sluit, is het weg.')).toBeVisible();

  await expect(phone.page.getByText('De les is afgelopen. Bedankt voor het meedoen!')).toBeVisible();

  const late = await phoneAt(browser, `/join/${session.code}`);
  await expect(late.page.getByText('Deze les bestaat niet of is afgelopen. Controleer de code.')).toBeVisible();

  await page.reload();
  await expect(page.getByText('Deze les is afgelopen.')).toBeVisible();

  await quest.dispose();
  await phone.context.close();
  await late.context.close();
});
