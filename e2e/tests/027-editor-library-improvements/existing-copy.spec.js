import { test, expect } from '@playwright/test';
import { createTracker } from '../../helpers/org-api.js';
import { copyTakenOverCourse } from '../../helpers/references.js';
import { libraryCard, openLibraryCard, shareCourse } from '../../helpers/sharing.js';
import { createCourse, draftSteps, saveCourse } from '../../helpers/course.js';
import { uniqueName } from '../../helpers/admin.js';
import { ownCard, sharedWithB } from '../024-course-library-cards/helpers.js';

// Spec 027, US3: zien dat je al een eigen kopie hebt, op de kaart en in het venster, zonder te verversen.

const t = createTracker();
test.afterEach(() => t.cleanup());

const NOTICE =
  'Jullie hebben al een aangepaste kopie van deze cursus. Neem je hem opnieuw over, dan komt de oorspronkelijke cursus erbij. Jullie kopie verandert niet.';

test('van overnemen tot de kopie verwijderen: label en melding kloppen steeds', async ({ browser }) => {
  test.setTimeout(150_000);
  const { shared, b, api } = await sharedWithB(t, browser, '027-kopie');
  const { name } = shared.course;
  // Een tweede cursus van dezelfde organisatie, zonder kopie, om de hoogte van de kaarten te vergelijken.
  const video = draftSteps(shared.course).find((s) => s.stepType === 'video');
  const second = await createCourse(shared.api, { name: uniqueName('Zonder kopie'), description: shared.course.description, empty: true });
  await saveCourse(shared.api, second, [{ key: 'v', stepType: 'video', isStart: true, positionX: 0, positionY: 0, videoId: video.videoId, nextStepKey: null }]);
  await shareCourse(shared.api, second.id, { visibility: 'public' });

  const page = await t.pageAs(browser, b.loginCode);
  await page.setViewportSize({ width: 1366, height: 768 });
  const card = libraryCard(page, name);
  const label = page.locator('[data-test="has-copy-label"]');
  const taken = card.locator('[data-test="already-taken-over"]');
  const notice = page.locator('[data-test="has-copy-notice"]');
  const button = page.locator('[data-test="add-course"]');
  const place = async () => Object.values(await button.boundingBox()).map(Math.round);

  await page.goto('/course-library?tab=discover');
  await expect(card).toBeVisible();
  await expect(label).toHaveCount(0);
  await openLibraryCard(page, name);
  await button.click();
  await expect(button).toHaveAttribute('data-state', 'done');
  await page.locator('[data-test="details-close"]').click();

  // "Aanpassen", en met de link in de balk terug naar de bibliotheek.
  await copyTakenOverCourse(page, name);
  await page.locator('[data-test="back"]').click();
  await page.locator('[data-test="tab-discover"]').click();
  await expect(label).toHaveCount(1);
  await expect(card.locator('[data-test="has-copy-label"]')).toHaveText('Al een eigen kopie');
  await expect(taken).toHaveCount(0);
  const heights = await page.locator('[data-test="library-course"] .course-card').evaluateAll((cards) => cards.map((c) => c.getBoundingClientRect().height));
  expect(new Set(heights).size).toBe(1);

  // Het label is volledig te lezen, en de melding ook, zonder te scrollen.
  expect(await label.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await openLibraryCard(page, name);
  await expect(notice).toHaveText(NOTICE);
  await expect(notice).toBeInViewport({ ratio: 1 });
  await expect(button).toBeInViewport({ ratio: 1 });
  await expect(button).toHaveAccessibleDescription(NOTICE);

  // Opnieuw overnemen: één klik, de knop blijft op zijn plek, de kopie blijft bestaan.
  const before = await place();
  await button.click();
  await expect(button).toHaveAttribute('data-state', 'done');
  await expect(notice).toBeHidden();
  await expect.poll(place).toEqual(before);
  await page.locator('[data-test="details-close"]').click();
  await expect(taken).toBeVisible();
  await expect(label).toHaveCount(0);
  expect((await (await api.get('/api/organisation/courses')).json()).courses).toHaveLength(1);

  // De overgenomen cursus weg: het label is terug.
  await openLibraryCard(page, name);
  await page.locator('[data-test="remove-reference"]').click();
  await page.locator('.confirm-backdrop').getByRole('button', { name: 'Verwijderen', exact: true }).click();
  await expect(label).toHaveCount(1);

  // De kopie weg: geen label meer, zonder de pagina te verversen.
  await page.locator('[data-test="tab-mine"]').click();
  await ownCard(page, name).getByRole('button', { name: /verwijderen/i }).click();
  await page.locator('.confirm-backdrop').getByRole('button', { name: 'Cursus verwijderen', exact: true }).click();
  await expect(ownCard(page, name)).toHaveCount(0);
  await page.locator('[data-test="tab-discover"]').click();
  await expect(card).toBeVisible();
  await expect(label).toHaveCount(0);
});
