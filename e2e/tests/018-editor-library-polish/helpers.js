// Hulpfuncties voor de tests van spec 018 (kleine verbeteringen in de editor en de bibliotheken).
import { expect } from '@playwright/test';
import { uniqueName } from '../../helpers/admin.js';
import { createCourse, draftSteps, saveCourse } from '../../helpers/course.js';
import { openLibraryAs, uploadVideos } from '../../helpers/video-upload.js';

/** De schermbreedtes uit SC-001 en SC-002. */
export const WIDTHS = [1024, 1280, 1440, 1920];

/** Een unieke videonaam van precies 200 tekens, met of zonder spaties. */
export function longName(withSpaces) {
  const start = uniqueName(withSpaces ? 'Lange naam met spaties' : 'LangeNaamZonderSpaties');
  const filler = withSpaces ? ' redding bij de pier' : 'Reddingbijdepier';
  let name = start.replace(/\s|-/g, withSpaces ? ' ' : '');
  while (name.length < 200) name += filler;
  return name.slice(0, 200);
}

/** Controleert dat dit element (en de pagina) niet horizontaal scrollt. */
export async function expectNoHorizontalOverflow(page, selector) {
  const sizes = await page.evaluate((sel) => {
    const els = sel ? [...document.querySelectorAll(sel)] : [];
    const doc = document.scrollingElement;
    return {
      page: { scroll: doc.scrollWidth, client: doc.clientWidth },
      elements: els.map((el) => ({ scroll: el.scrollWidth, client: el.clientWidth })),
    };
  }, selector ?? null);
  expect.soft(sizes.page.scroll, 'de pagina scrollt horizontaal').toBeLessThanOrEqual(sizes.page.client);
  if (selector) {
    expect(sizes.elements.length, `${selector} bestaat`).toBeGreaterThan(0);
    for (const el of sizes.elements) expect.soft(el.scroll, `${selector} scrollt horizontaal`).toBeLessThanOrEqual(el.client);
  }
}

/** Controleert dat het element helemaal binnen het venster van de browser ligt. */
export async function expectInViewport(page, locator) {
  const box = await locator.boundingBox();
  const { width, height } = page.viewportSize();
  expect(box, 'element zichtbaar').not.toBeNull();
  expect.soft(box.x).toBeGreaterThanOrEqual(0);
  expect.soft(box.x + box.width).toBeLessThanOrEqual(width + 0.5);
  expect(box.y + box.height).toBeLessThanOrEqual(height + 0.5);
}

/**
 * Een nieuwe organisatie met twee video's met een naam van 200 tekens (zonder en met spaties) en een cursus
 * waarin elk van beide video-blokken een van die video's heeft. Geeft de pagina (op /videos), de API, de cursus
 * en de twee namen.
 */
export async function courseWithLongNames(t, browser, tag) {
  const org = await t.organisation({ name: uniqueName(`E2E-018-${tag}`) });
  const api = await t.login(org.loginCode);
  const page = await openLibraryAs(t, browser, org);
  const names = [longName(false), longName(true)];
  await uploadVideos(page, [
    { file: 'valid-512x256.mp4', name: names[0], visibility: 'private' },
    { file: 'valid-opus-audio-512x256.mp4', name: names[1], visibility: 'private' },
  ]);
  const { videos } = await (await api.get('/api/organisation/videos')).json();
  const videoId = (name) => videos.find((v) => v.name === name).id;
  const created = await createCourse(api, { name: uniqueName(`018-${tag} cursus`) });
  const [answerA, answerB] = created.steps.find((s) => s.stepType === 'question').answers;
  const chosen = { [answerA.nextStepId]: videoId(names[0]), [answerB.nextStepId]: videoId(names[1]) };
  const course = await saveCourse(api, created, draftSteps(created).map((s) => (s.stepType === 'video' ? { ...s, videoId: chosen[s.id] } : s)));
  return { org, api, page, course, names };
}
