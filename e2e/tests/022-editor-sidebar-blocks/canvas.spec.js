import { test, expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { createTracker } from '../../helpers/org-api.js';
import { createCourse, openCourse, saveCourse } from '../../helpers/course.js';

// Spec 022 US4: blokken maken, verbinden en kiezen op het canvas, met echte muisbewegingen.

const t = createTracker();
test.afterEach(() => t.cleanup());

const video = (key, x, y, extra = {}) => ({ key, stepType: 'video', isStart: false, positionX: x, positionY: y, videoId: null, nextStepKey: null, ...extra });

/** Drie losse videoblokken: A linksboven (start), B rechtsboven en C rechtsonder. */
async function openThree(browser, tag) {
  const org = await t.organisation({ name: uniqueName(`E2E-022-${tag}`) });
  const api = await t.login(org.loginCode);
  const created = await createCourse(api, { name: uniqueName(`022 ${tag} cursus`) });
  const course = await saveCourse(api, created, [video('a', 0, 0, { isStart: true }), video('b', 320, 0), video('c', 320, 320)]);
  const page = await t.pageAs(browser, org.loginCode);
  await openCourse(page, course.id);
  const at = (x, y) => course.steps.find((s) => s.positionX === x && s.positionY === y).id;
  const [a, b, c] = [at(0, 0), at(320, 0), at(320, 320)];
  const node = (id) => page.locator(`.vue-flow__node[data-id="s${id}"]`);
  await expect(node(a)).toBeVisible();
  await page.waitForTimeout(400); // het beginbeeld van het canvas wordt even na het laden gekozen
  return { page, node, a, b, c };
}
const edges = (page) => page.getByRole('img', { name: /^Edge from / });
const edge = (page, from, to) => page.getByRole('img', { name: `Edge from s${from} to s${to}` });
const centre = async (locator) => {
  const box = await locator.boundingBox();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};
async function drag(page, from, to) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 5 });
  await page.mouse.move(to.x, to.y, { steps: 5 });
  await page.mouse.up();
}
const point = (node) => centre(node.locator('.vue-flow__handle.h-out'));
const scale = (page) => page.locator('.vue-flow__transformationpane').evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a);

test('slepen naar een lege plek geeft het korte menu en maakt een verbonden blok', async ({ browser }) => {
  const { page, node, a } = await openThree(browser, 'leeg');
  const from = await point(node(a));
  await expect(node(a).locator('[data-test="plus"]')).toBeVisible();
  await drag(page, from, { x: from.x, y: from.y + 130 });
  const menu = page.locator('[data-test="connect-menu"]');
  await expect(menu.getByRole('menuitem')).toHaveText(['Nieuw videoblok', 'Nieuw vraagblok']);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(menu).toHaveCount(0);
  await expect(page.locator('aside.panel').getByRole('heading', { name: 'Vraagblok' })).toBeVisible();
  await expect(edges(page)).toHaveCount(1);
  await expect(node(a).locator('[data-test="plus"]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Ongedaan maken' }).click();
  await expect(node(a).locator('[data-test="plus"]')).toBeVisible();
});

test('slepen naar een bestaand blok verbindt zonder menu, en opnieuw slepen vervangt de lijn', async ({ browser }) => {
  const { page, node, a, b, c } = await openThree(browser, 'bestaand');
  await drag(page, await point(node(a)), await centre(node(b)));
  await expect(edge(page, a, b)).toHaveCount(1);
  await expect(page.locator('[data-test="connect-menu"]')).toHaveCount(0);
  await expect(node(a).locator('[data-test="plus"]')).toHaveCount(0);

  await drag(page, await point(node(a)), await centre(node(c)));
  await expect(edge(page, a, c)).toHaveCount(1);
  await expect(edges(page)).toHaveCount(1);

  // Een klik op het verbonden punt biedt ook "Verbinding weghalen".
  const from = await point(node(a));
  await page.mouse.click(from.x, from.y);
  await page.locator('[data-test="remove-connection"]').click();
  await expect(edges(page)).toHaveCount(0);
  await expect(node(a).locator('[data-test="plus"]')).toBeVisible();
});

for (const zoom of [1, 0.5, 1.5]) {
  test(`klikken met een kleine beweging opent de sidebar, verder slepen verplaatst (zoom ${zoom})`, async ({ browser }) => {
    const { page, node, a, b } = await openThree(browser, `zoom${zoom * 10}`);
    const button = zoom > 1 ? 'Inzoomen' : 'Uitzoomen';
    for (let i = 0; i < 12 && (zoom > 1 ? (await scale(page)) < zoom - 0.05 : zoom < 1 && (await scale(page)) > zoom + 0.05); i++) {
      await page.getByRole('button', { name: button }).click();
      await page.waitForTimeout(200);
    }
    const panel = page.locator('aside.panel');
    const selected = (id) => node(id).locator('[data-test="block"].selected');
    const clickMoving = async (id) => {
      const p = await centre(node(id).locator('.body .t')); // bij inzoomen ligt de topbar over de miniatuur
      await page.mouse.move(p.x, p.y);
      await page.mouse.down();
      await page.mouse.move(p.x + 2, p.y + 2, { steps: 2 });
      await page.mouse.up();
    };
    await clickMoving(b);
    await expect(selected(b)).toHaveCount(1);
    await expect(panel).toBeVisible();
    // Ook als de sidebar van een ander blok open is.
    await clickMoving(a);
    await expect(selected(a)).toHaveCount(1);
    await expect(selected(b)).toHaveCount(0);

    const before = await centre(node(a));
    await drag(page, await centre(node(a).locator('.body .t')), { x: before.x + 80, y: before.y + 60 });
    const after = await centre(node(a));
    expect(after.x - before.x).toBeGreaterThan(30);
  });
}

test('blokken zijn even breed en de lijn sluit aan op het videoblok', async ({ browser }) => {
  const { page, node, a, b } = await openThree(browser, 'lijn');
  await page.getByRole('button', { name: 'Vraagblok' }).click();
  const question = page.locator('.vue-flow__node').filter({ hasText: 'Vraagblok' });
  await expect(question).toBeVisible();
  expect((await node(a).boundingBox()).width).toBeCloseTo((await question.boundingBox()).width, 0);
  await page.keyboard.press('Escape');

  // Het plusje steekt onder het blok uit en is daar ook zelf te gebruiken.
  const plus = await node(a).locator('[data-test="plus"]').boundingBox();
  await drag(page, { x: plus.x + plus.width / 2, y: plus.y + plus.height - 3 }, await centre(node(b)));
  await expect(edge(page, a, b)).toHaveCount(1);
  const gap = await page.evaluate((id) => {
    const path = document.querySelector('.vue-flow__edge-path');
    const start = path.getPointAtLength(0).matrixTransform(path.getScreenCTM());
    return start.y - document.querySelector(`.vue-flow__node[data-id="s${id}"]`).getBoundingClientRect().bottom;
  }, a);
  expect(Math.abs(gap)).toBeLessThan(2);
});

test('een blok kiezen kan met het toetsenbord', async ({ browser }) => {
  const { page, node, b } = await openThree(browser, 'toets');
  await expect(node(b)).toHaveAttribute('aria-label', 'Videoblok: Kies een video');
  await node(b).focus();
  await page.keyboard.press('Enter');
  await expect(node(b).locator('[data-test="block"].selected')).toHaveCount(1);
  await expect(page.locator('aside.panel').getByRole('heading', { name: 'Videoblok' })).toBeVisible();
});
