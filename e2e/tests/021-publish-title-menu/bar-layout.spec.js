import { test, expect } from '@playwright/test';
import { createTracker } from '../../helpers/org-api.js';
import {
  createCompleteCourse, createCourse, draftSteps, expectPublishState, openCourse, openCourseMenu, publishCourse, publishInEditor, saveCourse,
} from '../../helpers/course.js';
import { LONG_NAME, SHORT_NAME, WIDTHS, expectSameBar, measureBar, renameCourse } from '../020-editor-topbar/helpers.js';

// Spec 021, US5 (FR-034): de topbar is altijd één regel, met de knoppen direct na de titel. Niets
// verschuift bij een andere publicatietoestand of "Bezig…", en rechts ook niet bij een andere titel of een eerste video.

const t = createTracker();
test.afterEach(() => t.cleanup());

const BAR_HEIGHT = 57;

/** Meet de topbar op elke breedte en controleert dat hij op één regel in beeld past. */
async function measureAll(page, id, label, ready) {
  const result = {};
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    await openCourse(page, id);
    await ready?.();
    const measured = await measureBar(page);
    result[width] = measured;
    expect.soft(measured.bar.h, `${label} bij ${width} px: hoogte`).toBeLessThanOrEqual(BAR_HEIGHT + 1);
    for (const part of measured.parts) {
      expect.soft(part.x, `${label} bij ${width} px: ${part.name} links in beeld`).toBeGreaterThanOrEqual(0);
      expect.soft(part.x + part.w, `${label} bij ${width} px: ${part.name} rechts in beeld`).toBeLessThanOrEqual(measured.bar.x + measured.bar.w);
    }
    // Publiceren, beschikbaarheid en Opslaan zijn even groot, en de eerste twee staan direct na de titel.
    const [slot, publish, who, save] = ['title-slot', 'publish-control', 'availability-control', 'save'].map((name) => measured.parts.find((p) => p.name === name));
    for (const part of [who, save]) {
      expect.soft([part.w, part.h], `${label} bij ${width} px: ${part.name} even groot als publiceren`).toEqual([publish.w, publish.h]);
    }
    expect.soft(publish.x - (slot.x + slot.w), `${label} bij ${width} px: publiceren direct na de titel`).toBeLessThanOrEqual(13);
    measured.parts.slice(1).forEach((part, i) => {
      const left = measured.parts[i];
      expect.soft(part.x, `${label} bij ${width} px: ${part.name} over ${left.name}`).toBeGreaterThanOrEqual(left.x + left.w);
    });
  }
  return result;
}
/** De knoppen rechts (na de beschikbaarheidsknop) staan vast, wat er links ook verandert. */
const expectSameRight = (before, after, label) => {
  const right = (m) => ({ ...m, parts: m.parts.slice(m.parts.findIndex((p) => p.name === 'availability-control') + 1) });
  for (const width of WIDTHS) expectSameBar(right(before[width]), right(after[width]), `${label} bij ${width} px`);
};
const expectSameAll = (before, after, label) => {
  for (const width of WIDTHS) expectSameBar(before[width], after[width], `${label} bij ${width} px`);
};

test('US5: de knoppen staan direct na de titel en verschuiven niet bij een andere publicatietoestand', async ({ browser }) => {
  test.setTimeout(180_000);
  const { api, page, course } = await createCompleteCourse(t, browser, '021-US5');
  await renameCourse(api, course, SHORT_NAME);
  const before = await measureAll(page, course.id, 'korte titel', () => expectPublishState(page, 'off'));

  // De titelknop is zo breed als de titel, met een maximum.
  const slotWidth = (measured) => measured[1920].parts.find((p) => p.name === 'title-slot').w;
  expect(slotWidth(before)).toBeLessThan(210);

  // Onderaan het titelmenu: twee even grote knoppen onder elkaar, de versie er los van.
  const panel = await openCourseMenu(page);
  const who = await panel.locator('[data-test="availability-button"]').boundingBox();
  const remove = await panel.locator('[data-test="delete-course"]').boundingBox();
  const version = await panel.locator('[data-test="course-version"]').boundingBox();
  for (const key of ['x', 'width', 'height']) expect.soft(Math.abs(who[key] - remove[key]), `knoppen: ${key}`).toBeLessThanOrEqual(1);
  expect(remove.y).toBeGreaterThan(who.y + who.height);
  expect(version.x - (who.x + who.width)).toBeGreaterThanOrEqual(24);

  await renameCourse(api, course, LONG_NAME);
  const long = await measureAll(page, course.id, 'lange titel');
  expectSameRight(before, long, 'lange titel');
  expect(slotWidth(long)).toBe(420);
  const cut = await page.locator('[data-test="course-menu"] .name').evaluate((el) => ({
    overflow: getComputedStyle(el).textOverflow, tooLong: el.scrollWidth > el.clientWidth,
  }));
  expect(cut).toEqual({ overflow: 'ellipsis', tooLong: true });

  await publishCourse(api, course.id);
  expectSameAll(long, await measureAll(page, course.id, 'bijgewerkt', () => expectPublishState(page, 'current')), 'bijgewerkt');
  await renameCourse(api, course, SHORT_NAME);
  expectSameAll(before, await measureAll(page, course.id, 'niet bijgewerkt', () => expectPublishState(page, 'outdated')), 'niet bijgewerkt');
});

test('US5: niets verschuift tijdens "Bezig…", op elke breedte', async ({ browser }) => {
  test.setTimeout(180_000);
  const { api, page, course } = await createCompleteCourse(t, browser, '021-US5-bezig');
  await page.route(`**/api/organisation/courses/${course.id}/publish`, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return route.fallback();
  });
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    await openCourse(page, course.id);
    const before = await measureBar(page);
    await publishInEditor(page);
    await expect(page.locator('[data-test="publish-control"]')).toContainText('Bezig…');
    expectSameBar(before, await measureBar(page), `bezig bij ${width} px`);
    await expectPublishState(page, 'current');
    expectSameBar(before, await measureBar(page), `gepubliceerd bij ${width} px`);
    expect((await api.post(`/api/organisation/courses/${course.id}/unpublish`)).status()).toBe(200);
  }
});

test('US5: het label 360° bij een eerste video verschuift rechts niets', async ({ browser }) => {
  test.setTimeout(120_000);
  const { api, page, course } = await createCompleteCourse(t, browser, '021-US5-video');
  const videoId = course.steps.find((s) => s.stepType === 'video').videoId;
  const empty = await createCourse(api, { name: 'Nog zonder video' });
  const pill = page.locator('[data-test="editor-video-mode"]');
  const before = await measureAll(page, empty.id, 'zonder video', () => expect(pill).toHaveCount(0));
  let used = false;
  await saveCourse(api, empty, draftSteps(empty).map((s) => {
    if (s.stepType !== 'video' || used) return s;
    used = true;
    return { ...s, videoId };
  }));
  expectSameRight(before, await measureAll(page, empty.id, 'eerste video', () => expect(pill).toHaveText('360°')), 'eerste video');
});
