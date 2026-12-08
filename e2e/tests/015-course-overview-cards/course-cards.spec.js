import { test, expect } from '@playwright/test';
import { createTracker } from '../../helpers/org-api.js';
import { takenOverRow } from '../../helpers/references.js';
import { threeKinds } from './helpers.js';

// Spec 015, US1 en US2 (quickstart 1, 2, 4, 6, 7): elke cursus als dezelfde kaart, met thumbnail.

const t = createTracker();
test.afterEach(() => t.cleanup());

test('US1/US2: eigen cursus, eigen kopie en overgenomen cursus in dezelfde kaart', async ({ browser }) => {
  test.setTimeout(240_000);
  const { page, ownNames, sharedName, copyId } = await threeKinds(t, browser, 'kaart', { ownCount: 3 });
  await page.setViewportSize({ width: 1280, height: 800 });
  // Sinds spec 016 staan eigen cursussen en kopieën onder "Mijn cursussen", overgenomen cursussen onder "Overgenomen".
  const own = page.locator('li.row').filter({ hasText: ownNames[0] });
  const copy = page.locator('li.row').filter({ has: page.locator('[data-test="based-on"]') });
  const takenOver = takenOverRow(page, sharedName);
  const tabOf = (card) => (card === takenOver ? 'taken-over' : 'mine');
  await page.goto('/course-library?tab=taken-over');
  await expect(takenOver.locator('[data-test="taken-over-pill"]')).toHaveText(/^Overgenomen van /);
  await page.goto('/course-library?tab=mine');
  await expect(own.locator('[data-test="origin"]')).toHaveText('Eigen');
  await expect(copy.locator('[data-test="based-on"]')).toHaveText(/^Gebaseerd op .+ van /);

  // Dezelfde hoogte en dezelfde volgorde van de onderdelen (SC-001, SC-002).
  const heights = [];
  for (const card of [own, copy, takenOver]) {
    await page.goto(`/course-library?tab=${tabOf(card)}`);
    const box = await card.locator('.course-card').boundingBox();
    heights.push(Math.round(box.height));
    const xs = [];
    for (const part of ['.cc-thumb', '.cc-logo', '.cc-status', '.cc-description']) {
      xs.push((await card.locator(part).boundingBox()).x);
    }
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
  }
  expect(new Set(heights).size).toBe(1);

  // Tellers op elke kaart.
  await expect(takenOver.locator('[data-test="course-counts"]')).toHaveText('2 video’s · 1 vraag');
  await page.goto('/course-library?tab=mine');
  await expect(own.locator('[data-test="course-counts"]')).toHaveText('2 video’s · 1 vraag');

  // Thumbnails: de kopie en de overgenomen cursus hebben een afbeelding; de eigen cursus zonder video's de vervangende.
  for (const card of [copy, takenOver]) {
    await page.goto(`/course-library?tab=${tabOf(card)}`);
    const img = card.locator('img.cc-thumb');
    await expect(img).toBeVisible();
    await expect.poll(() => img.evaluate((el) => el.complete && el.naturalWidth > 0)).toBe(true);
  }
  await page.goto('/course-library?tab=mine');
  await expect(own.locator('[data-test="thumbnail-placeholder"]')).toBeVisible();

  // Vier kaarten passen samen in de hoogte van het venster (SC-004). Sinds spec 016 staan de tabbladen en de
  // werkbalk boven de lijst; daarom meten we de vier kaarten zelf, niet hun plek op de pagina.
  const fourHigh = await page.locator('li.row').evaluateAll((rows) => {
    const first = rows[0].getBoundingClientRect();
    const fourth = rows[3].getBoundingClientRect();
    return fourth.bottom - first.top <= window.innerHeight;
  });
  expect(fourHigh).toBe(true);

  // Klikken: eigen kopie → editor; overgenomen → venster.
  await copy.locator('.cc-description').click();
  await expect(page).toHaveURL(new RegExp(`/courses/${copyId}$`));
  await page.goto('/course-library?tab=taken-over');
  await takenOverRow(page, sharedName).locator('.cc-logo').click();
  await expect(page.getByRole('dialog', { name: sharedName })).toBeVisible();
  await page.goto('/course-library?tab=mine');

  // Toetsenbord: de naam is het hoofdelement; bij focus de volledige beschrijving, Enter opent de editor.
  const ownCard = page.locator('li.row').filter({ hasText: ownNames[0] });
  await ownCard.locator('.cc-main').focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(ownCard.locator('.cc-tip')).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/courses\/\d+$/);
});
