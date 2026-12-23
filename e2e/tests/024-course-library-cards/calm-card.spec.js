import { test, expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { createTracker } from '../../helpers/org-api.js';
import { createCourse, draftSteps, saveCourse } from '../../helpers/course.js';
import { addReference, openTakenOver, takenOverRow } from '../../helpers/references.js';
import { fitsScreen, ownCard, sharedWithB } from './helpers.js';

// Spec 024, US3 en US4: een rustige card, en de korte melding bij "Aanpassen".

const t = createTracker();
test.afterEach(() => t.cleanup());

/** De delen van de card die buiten de card vallen of zelf afgekapt zijn, als namen van klassen. */
const outside = (card) =>
  card.locator('.course-card').evaluate((el) => {
    const outer = el.getBoundingClientRect();
    const cut = [...el.querySelectorAll('.cc-status, .cc-status *, .cc-media, .cc-tags')].filter((part) => {
      const r = part.getBoundingClientRect();
      return r.height && !part.matches('.stack-ghost') && (r.top < outer.top || r.bottom > outer.bottom || r.right > outer.right);
    });
    const labels = el.querySelector('.cc-labels');
    if (labels && labels.scrollHeight > labels.clientHeight + 1) cut.push(labels);
    return cut.map((part) => part.className);
  });

test('cards zijn even hoog, en ook met de meeste labels valt niets buiten beeld', async ({ browser }) => {
  test.setTimeout(120_000);
  const { shared, api: apiB, b } = await sharedWithB(t, browser, 'rust');
  await addReference(apiB, shared.course.id);
  // Het langste geval: wijzigingen die nog niet gepubliceerd zijn, en overgenomen door een organisatie.
  const doc = await (await shared.api.get(`/api/organisation/courses/${shared.course.id}`)).json();
  await saveCourse(shared.api, doc, draftSteps(doc).map((s) => (s.stepType === 'question' ? { ...s, questionText: 'Een andere vraag?' } : s)));
  const plain = await createCourse(shared.api, { name: uniqueName('024 concept') });

  const { page } = shared;
  for (const width of [1280, 901]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/course-library?tab=mine');
    const full = ownCard(page, shared.course.name);
    await expect(full.locator('[data-test="course-labels"]')).toContainText('Gepubliceerd · wijzigingen nog niet gepubliceerd');
    await expect(full.locator('[data-test="course-receivers"]')).toHaveText('Overgenomen door 1 organisatie');
    // Status, "Overgenomen door …" en de aantallen beginnen op dezelfde plek.
    const starts = await full.locator('[data-test="publication-status"], [data-test="course-receivers"], [data-test="course-counts"]').evaluateAll((parts) =>
      parts.map((part) => {
        const range = document.createRange();
        range.selectNodeContents(part);
        return Math.round(range.getBoundingClientRect().left);
      }),
    );
    expect(starts).toHaveLength(3);
    expect(new Set(starts).size, `${width} px: ${starts}`).toBe(1);
    // Een card is 164 px hoog. Met een breder lettertype (Linux in de CI) lopen de labels over meer regels; dan mag de
    // card hooguit één regel per label hoger worden, zodat er niets wegvalt.
    const height = async (name) => Math.round((await ownCard(page, name).locator('.course-card').boundingBox()).height);
    expect(await height(plain.name), `${width} px`).toBe(164);
    const most = await height(shared.course.name);
    expect(most, `${width} px`).toBeGreaterThanOrEqual(164);
    expect(most, `${width} px`).toBeLessThanOrEqual(164 + 2 * 18);
    expect(await outside(full), `${width} px`).toEqual([]);
    expect(await fitsScreen(page)).toBe(true);
  }
  await page.setViewportSize({ width: 375, height: 740 });
  expect(await fitsScreen(page)).toBe(true);
  await expect(ownCard(page, shared.course.name)).not.toContainText(/op de quest|versie \d|bewerkt/i);

  // De langste melding bij een overgenomen cursus.
  await shared.api.put(`/api/organisation/courses/${shared.course.id}/availability`, { data: { visibility: 'private', accessOrganisationIds: [] } });
  const pageB = await t.pageAs(browser, b.loginCode);
  await openTakenOver(pageB);
  for (const width of [1280, 901]) {
    await pageB.setViewportSize({ width, height: 800 });
    const row = takenOverRow(pageB, shared.course.name);
    await expect(row.locator('[data-test="withdrawn"]')).toHaveText('De eigenaar deelt deze cursus niet meer met jullie. Jullie houden de huidige versie.');
    expect(await outside(row), `${width} px`).toEqual([]);
  }

  // Een klik op de card opent nog steeds het venster met alle informatie.
  await takenOverRow(pageB, shared.course.name).locator('.cc-description').click();
  await expect(pageB.locator('[data-test="taken-over-details"]')).toContainText('Gepubliceerd op');
  await expect(pageB.locator('[data-test="chosen-version"]')).toHaveText('1');
});

test('de melding bij "Aanpassen" past ook met een heel lange organisatienaam op een telefoon', async ({ browser }) => {
  test.setTimeout(120_000);
  const { shared, b, api } = await sharedWithB(t, browser, 'lang');
  await addReference(api, shared.course.id);
  const page = await t.pageAs(browser, b.loginCode);
  await page.setViewportSize({ width: 375, height: 740 });
  // De naam van de eigenaar op de maximale lengte, zonder spaties.
  const name = 'Z'.repeat(255);
  await page.route('**/api/organisation/course-references', async (route) => {
    const response = await route.fetch();
    const json = await response.json();
    for (const r of json.references) r.owner.name = name;
    await route.fulfill({ response, json });
  });
  await openTakenOver(page);
  await takenOverRow(page, shared.course.name).locator('button.cc-main').click();
  await page.locator('[data-test="copy-reference"]').focus();
  await page.keyboard.press('Enter');
  const question = page.locator('.confirm-backdrop');
  await expect(question).toContainText(`Deze cursus is van ${name}. Wil je hem aanpassen, dan maak je een eigen kopie.`);
  for (const label of ['Annuleren', 'Kopie maken']) await expect(question.getByRole('button', { name: label })).toBeInViewport({ ratio: 1 });
  expect(await question.locator('.modal').evaluate((el) => [...el.querySelectorAll('*')].every((x) => x.getBoundingClientRect().right <= window.innerWidth))).toBe(true);
  await question.getByRole('button', { name: 'Annuleren' }).focus();
  await page.keyboard.press('Enter');
  await expect(question).toHaveCount(0);
  await expect(page.locator('[data-test="taken-over-details"]')).toBeVisible();
});
