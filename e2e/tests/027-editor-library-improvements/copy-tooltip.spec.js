import { test, expect } from '@playwright/test';
import { createTracker } from '../../helpers/org-api.js';
import { addReference, copyTakenOverCourse } from '../../helpers/references.js';
import { createCourse } from '../../helpers/course.js';
import { uniqueName } from '../../helpers/admin.js';
import { ownCard, sharedWithB } from '../024-course-library-cards/helpers.js';

// Spec 027, US5 (6.10 en 6.11): de uitleg waarom een kopie op Privé vaststaat, staat er snel, ook met het toetsenbord.

const t = createTracker();
test.afterEach(() => t.cleanup());

const REASON = 'Een aangepaste cursus is alleen voor jouw organisatie en kan niet gedeeld worden.';
const visibleTip = (page) => page.locator('[data-test="quick-tooltip"]:visible');

/** Meet in de browser hoelang het duurt van aanwijzen (`mouseenter`) of focus tot de uitleg zichtbaar is, in ms. */
async function measure(button, event, action) {
  await button.evaluate((el, name) => {
    window.tipMs = null;
    el.addEventListener(
      name,
      () => {
        const start = performance.now();
        const tip = document.getElementById(el.getAttribute('aria-describedby'));
        const check = () => (tip.checkVisibility() ? (window.tipMs = performance.now() - start) : requestAnimationFrame(check));
        check();
      },
      { once: true },
    );
  }, event);
  await action();
  await expect.poll(() => button.evaluate(() => window.tipMs)).not.toBe(null);
  return button.evaluate(() => window.tipMs);
}

/** Alles aan de uitleg op één plek, met `button` als knop van de kopie. */
async function checkTooltip(page, button) {
  const place = async () => Object.values(await button.boundingBox()).map(Math.round);
  const before = await place();
  await page.mouse.move(0, 0);

  expect(await measure(button, 'mouseenter', () => button.hover())).toBeLessThanOrEqual(200);
  await expect(visibleTip(page)).toHaveText(REASON);
  await expect(visibleTip(page)).toHaveCount(1);
  await expect(visibleTip(page)).toBeInViewport({ ratio: 1 });
  expect(await place()).toEqual(before);
  await expect(button).not.toHaveAttribute('title');

  // Van de knop naar de uitleg: hij blijft staan. Daarna weg.
  await visibleTip(page).hover();
  await page.waitForTimeout(300);
  await expect(visibleTip(page)).toHaveCount(1);
  await page.mouse.move(0, 0);
  await expect(visibleTip(page)).toHaveCount(0);

  // Een klik, Enter of spatie opent geen menu; de uitleg blijft staan.
  await button.click({ force: true }); // de knop staat vast (aria-disabled)
  for (const key of ['Enter', 'Space']) await page.keyboard.press(key);
  await expect(page.locator('[data-test="availability-menu"]')).toHaveCount(0);
  await expect(visibleTip(page)).toHaveCount(1);
  await page.mouse.move(0, 0);

  // Met Tab: meteen, en weg bij de volgende Tab.
  await page.keyboard.press('Shift+Tab');
  await expect(visibleTip(page)).toHaveCount(0);
  expect(await measure(button, 'focus', () => page.keyboard.press('Tab'))).toBeLessThanOrEqual(200);
  await expect(button).toBeFocused();
  await expect(button).toHaveAccessibleDescription(REASON);
  await page.keyboard.press('Tab');
  await expect(visibleTip(page)).toHaveCount(0);
}

test('op de kaart en in de bovenbalk: snel, helemaal in beeld, en niets verspringt', async ({ browser }) => {
  test.setTimeout(60_000);
  const { shared, b, api } = await sharedWithB(t, browser, '027-uitleg');
  await addReference(api, shared.course.id);
  const page = await t.pageAs(browser, b.loginCode);
  await page.setViewportSize({ width: 1366, height: 768 });
  await copyTakenOverCourse(page, shared.course.name);

  // In de editor sluit Escape alleen de uitleg; het open blok blijft open.
  const bar = page.locator('.left > [data-test="availability-control"] button');
  await checkTooltip(page, bar);
  await page.locator('.vue-flow__node').first().click();
  const selected = page.locator('.vue-flow__node.selected');
  await expect(selected).toHaveCount(1);
  await bar.hover();
  await expect(visibleTip(page)).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(visibleTip(page)).toHaveCount(0);
  await expect(selected).toHaveCount(1);

  // Genoeg nieuwere cursussen, zodat de kopie onderaan staat en de uitleg eronder niet past.
  for (let i = 0; i < 5; i++) await createCourse(api, { name: uniqueName(`Eigen ${i}`), description: 'Een eigen cursus.', empty: true });
  await page.goto('/course-library?tab=mine');
  const button = ownCard(page, shared.course.name).locator('[data-test="availability-button"]');
  await button.evaluate((el) => el.scrollIntoView({ block: 'end' }));
  await checkTooltip(page, button);
});
