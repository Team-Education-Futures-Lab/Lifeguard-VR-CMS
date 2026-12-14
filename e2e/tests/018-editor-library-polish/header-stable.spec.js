import { test, expect } from '@playwright/test';
import { createTracker } from '../../helpers/org-api.js';
import { createCompleteCourse, openCourse } from '../../helpers/course.js';
import { WIDTHS } from './helpers.js';

// Spec 018, US2 (FR-005 t/m FR-007, SC-002): de kop van de editor verspringt niet bij opslaan, bij een andere
// controlestatus en bij publiceren. Elk onderdeel blijft binnen 1 px op zijn plek en de kop blijft even hoog.

const t = createTracker();
test.afterEach(() => t.cleanup());

/** De plek en grootte van de kop en van elk onderdeel erin (de melding na opslaan telt niet mee). */
async function measure(page) {
  return page.evaluate(() => {
    const bar = document.querySelector('header.bar');
    const parts = [...bar.querySelectorAll(':scope > *, :scope .right > *, :scope .publication-bar > *')]
      .filter((el) => el.dataset.test !== 'saved-flash' && !el.classList.contains('right') && !el.classList.contains('publication-bar'));
    const box = (el) => {
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height };
    };
    return {
      bar: box(bar),
      parts: parts.map((el) => ({ name: el.dataset.test || el.className || el.tagName, ...box(el) })),
    };
  });
}

/** Elk onderdeel binnen 1 px gelijk, de kop even hoog. `skip`: namen die mogen veranderen. */
function expectSame(before, after, label, skip = []) {
  expect.soft(Math.abs(after.bar.h - before.bar.h), `${label}: hoogte van de kop`).toBeLessThanOrEqual(1);
  expect(after.parts.length, `${label}: aantal onderdelen`).toBe(before.parts.length);
  before.parts.forEach((part, i) => {
    if (skip.some((name) => part.name.includes(name))) return;
    const now = after.parts[i];
    for (const key of ['x', 'y', 'w', 'h']) {
      expect.soft(Math.abs(now[key] - part[key]), `${label}: ${part.name} ${key}`).toBeLessThanOrEqual(1);
    }
  });
}

/** Vertraagt de volgende verzoeken met deze methode naar de cursus, zodat we "tijdens" kunnen meten. */
async function delay(page, method, pattern) {
  await page.route(pattern, async (route) => {
    if (route.request().method() !== method) return route.fallback();
    await new Promise((resolve) => setTimeout(resolve, 1500));
    return route.fallback();
  });
}

test('US2: de kop verspringt niet bij opslaan en bij een andere controlestatus', async ({ browser }) => {
  test.setTimeout(300_000);
  const { page, course } = await createCompleteCourse(t, browser, '018-header');
  await delay(page, 'PUT', `**/api/organisation/courses/${course.id}`);

  for (const width of WIDTHS) {
    await test.step(`${width} px`, async () => {
      await page.setViewportSize({ width, height: 900 });
      await openCourse(page, course.id, { view: 'Canvas + paneel' });
      await expect(page.locator('[data-test="complete"]')).toBeVisible();
      const complete = await measure(page);

      // Een nieuwe vraag: de controlestatus wordt "N nog te doen".
      await page.getByRole('button', { name: 'Vraag', exact: true }).click();
      await expect(page.locator('[data-test="todo"]')).toBeVisible();
      const todo = await measure(page);
      expectSame(complete, todo, 'controlestatus');

      // Opslaan: tijdens, direct na en nadat de melding verdwenen is.
      await page.locator('[data-test="save"]').click();
      await expect(page.locator('[data-test="save"]')).toContainText('Opslaan…');
      expectSame(todo, await measure(page), 'tijdens opslaan');
      await expect(page.locator('[data-test="saved-flash"]')).toContainText('Opgeslagen, nog');
      expectSame(todo, await measure(page), 'na opslaan');
      await expect(page.locator('[data-test="saved-flash"]')).toHaveText('', { timeout: 5000 });
      expectSame(todo, await measure(page), 'na de melding');

      // Ongedaan maken: weer compleet, en weer opslaan (melding "Concept opgeslagen").
      await page.keyboard.press('Control+z');
      await expect(page.locator('[data-test="complete"]')).toBeVisible();
      expectSame(complete, await measure(page), 'weer compleet');
      await page.locator('[data-test="save"]').click();
      await expect(page.locator('[data-test="saved-flash"]')).toContainText('Concept opgeslagen');
      expectSame(complete, await measure(page), 'na opslaan (compleet)');
    });
  }
});

test('US2: de kop verspringt niet bij publiceren', async ({ browser }) => {
  test.setTimeout(120_000);
  const { page, course } = await createCompleteCourse(t, browser, '018-header-pub');
  await delay(page, 'POST', `**/api/organisation/courses/${course.id}/publish`);
  await page.setViewportSize({ width: 1280, height: 900 });
  await openCourse(page, course.id, { view: 'Canvas + paneel' });
  const before = await measure(page);

  await page.locator('[data-test="publish-menu"]').click();
  await page.locator('[data-test="publish"]').click();
  await page.getByRole('alertdialog', { name: 'Publiceren?' }).getByRole('button', { name: 'Publiceren' }).click();
  await expect(page.locator('[data-test="publish-menu"]')).toContainText('Bezig…');
  expectSame(before, await measure(page), 'tijdens publiceren');
  await expect(page.locator('[data-test="saved-flash"]')).toContainText('Gepubliceerd als versie 1');
  // De publicatiestatus verandert na publiceren ("Gepubliceerd · versie 1") en het menu ernaast schuift mee; de rest niet.
  expectSame(before, await measure(page), 'na publiceren', ['publication-status', 'publish-menu']);
});
