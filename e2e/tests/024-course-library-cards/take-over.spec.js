import { test, expect } from '@playwright/test';
import { createTracker } from '../../helpers/org-api.js';
import { libraryCard, openLibraryCard } from '../../helpers/sharing.js';
import { sharedWithB } from './helpers.js';

// Spec 024, US1: een cursus overnemen met één klik; de knop zelf toont of het gelukt is.

const t = createTracker();
test.afterEach(() => t.cleanup());

const button = (page) => page.getByRole('dialog').locator('[data-test="add-course"]');
const box = async (locator) => Object.values(await locator.boundingBox()).map(Math.round);
const REFERENCES = '**/api/organisation/course-references';

/** Opent het venster van de cursus als organisatie B. */
async function openAsB(page, name) {
  await page.goto('/course-library?tab=discover');
  await openLibraryCard(page, name);
  await expect(button(page)).toHaveAttribute('data-state', 'idle');
}
/** Contrast (WCAG) van de zichtbare tekst in de knop op de kleur van de knop, gemeten in de browser. */
const contrast = (locator) =>
  locator.evaluate((el) => {
    const luminance = (color) => {
      const [r, g, b] = color.match(/[\d.]+/g).slice(0, 3).map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const { color } = getComputedStyle(el.querySelector('span:not(.stack-ghost)'));
    const { backgroundColor } = getComputedStyle(el);
    const [light, dark] = [luminance(color), luminance(backgroundColor)].sort((a, b) => b - a);
    return (light + 0.05) / (dark + 0.05);
  });

test('één klik: groen op dezelfde plek, met een korte animatie en de focus op de knop', async ({ browser }) => {
  test.setTimeout(120_000);
  const { shared, b } = await sharedWithB(t, browser, 'klik');
  const page = await t.pageAs(browser, b.loginCode);
  await openAsB(page, shared.course.name);

  // Traag antwoord, zodat "bezig" te zien is; een dubbelklik stuurt één verzoek.
  const posts = [];
  let release;
  const waiting = new Promise((resolve) => (release = resolve));
  await page.route(REFERENCES, async (route) => {
    if (route.request().method() !== 'POST') return route.continue();
    posts.push(route.request().postDataJSON());
    await waiting;
    return route.continue();
  });
  const before = await box(button(page));
  await button(page).dblclick();
  await expect(button(page)).toHaveAttribute('data-state', 'busy');
  await expect(button(page)).toHaveText('Bezig met toevoegen…');
  await expect(page.locator('.confirm-backdrop')).toHaveCount(0);
  expect(await box(button(page))).toEqual(before);

  // Alle animaties van de knop samen duren hooguit 1 seconde (SC-003).
  await page.evaluate(() => {
    window.animated = [];
    document.addEventListener('animationstart', () => {
      for (const a of document.querySelector('[data-test="add-course"]').getAnimations({ subtree: true })) window.animated.push(a.effect.getComputedTiming().endTime);
    });
  });
  release();
  await expect(button(page)).toHaveAttribute('data-state', 'done');
  await expect(button(page)).toHaveText('Overgenomen');
  await expect.poll(() => page.evaluate(() => window.animated.length)).toBeGreaterThan(0);
  expect(Math.max(...(await page.evaluate(() => window.animated)))).toBeLessThanOrEqual(1000);
  await expect.poll(() => box(button(page))).toEqual(before);
  await expect(button(page)).toBeFocused();
  expect(await contrast(button(page))).toBeGreaterThanOrEqual(4.5);
  expect(posts).toEqual([{ courseId: shared.course.id }]);

  // De card en het aantal kloppen meteen; opnieuw openen toont het venster van een overgenomen cursus.
  await page.locator('[data-test="details-close"]').click();
  await expect(libraryCard(page, shared.course.name).locator('[data-test="already-taken-over"]')).toBeVisible();
  await expect(page.locator('[data-test="tab-taken-over"] [data-test="tab-count"]')).toHaveText('1');
  await openLibraryCard(page, shared.course.name);
  await expect(page.locator('[data-test="taken-over-details"]')).toBeVisible();
  await expect(button(page)).toHaveCount(0);

  // Verwijderen: een korte vraag, en daarna is de cursus weer over te nemen.
  await page.locator('[data-test="remove-reference"]').click();
  await expect(page.locator('.confirm-backdrop')).not.toContainText('blijft bestaan');
  await page.locator('.confirm-backdrop').getByRole('button', { name: 'Verwijderen', exact: true }).click();
  await expect(libraryCard(page, shared.course.name).locator('[data-test="already-taken-over"]')).toHaveCount(0);
  await openLibraryCard(page, shared.course.name);
  await expect(button(page)).toHaveAttribute('data-state', 'idle');
});

test('met "minder beweging" en het toetsenbord: meteen groen, zonder animatie', async ({ browser }) => {
  test.setTimeout(120_000);
  const { shared, b } = await sharedWithB(t, browser, 'rustig');
  const page = await t.pageAs(browser, b.loginCode);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/course-library?tab=discover');
  await libraryCard(page, shared.course.name).locator('button.cc-main').focus();
  await page.keyboard.press('Enter');
  await expect(button(page)).toBeVisible();
  await page.evaluate(() => {
    window.animated = 0;
    document.addEventListener('animationstart', () => window.animated++);
  });
  for (let i = 0; i < 10 && !(await button(page).evaluate((el) => el === document.activeElement)); i++) await page.keyboard.press('Tab');
  await expect(button(page)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(button(page)).toHaveAttribute('data-state', 'done');
  await expect(button(page)).toHaveCSS('background-color', 'rgb(46, 122, 78)');
  await expect(button(page)).toBeFocused();
  expect(await button(page).evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
  expect(await page.evaluate(() => window.animated)).toBe(0);
});

test('zonder verbinding staat er waarom het niet lukte, en daarna lukt het alsnog', async ({ browser }) => {
  test.setTimeout(120_000);
  const { shared, b, api } = await sharedWithB(t, browser, 'fout');
  const page = await t.pageAs(browser, b.loginCode);
  await page.setViewportSize({ width: 375, height: 740 });
  await openAsB(page, shared.course.name);
  await page.route(REFERENCES, (route) => (route.request().method() === 'POST' ? route.abort() : route.continue()));
  await button(page).click();
  const error = page.locator('[data-test="add-error"]');
  await expect(error).toHaveText('Overnemen is niet gelukt. Controleer je internetverbinding en probeer het opnieuw.');
  await expect(button(page)).toHaveAttribute('data-state', 'idle');
  await expect(button(page)).toBeInViewport({ ratio: 1 });

  // Venster dicht vóór de fout: een melding met de naam van de cursus.
  await page.unroute(REFERENCES);
  let fail;
  const waiting = new Promise((resolve) => (fail = resolve));
  await page.route(REFERENCES, async (route) => {
    if (route.request().method() !== 'POST') return route.continue();
    await waiting;
    return route.abort();
  });
  await button(page).click();
  await page.locator('[data-test="details-close"]').click();
  fail();
  await expect(page.getByText(`“${shared.course.name}”: Overnemen is niet gelukt.`)).toBeVisible();
  expect((await (await api.get('/api/organisation/course-references')).json()).references).toEqual([]);

  await page.unroute(REFERENCES);
  await openLibraryCard(page, shared.course.name);
  await button(page).click();
  await expect(button(page)).toHaveAttribute('data-state', 'done');
  await expect(error).toHaveCount(0);
  expect((await (await api.get('/api/organisation/course-references')).json()).references).toHaveLength(1);
});
