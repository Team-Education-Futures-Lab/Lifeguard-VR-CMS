// Hulpfuncties voor de tests van spec 020 (duidelijke topbar in de cursuseditor).
import { expect } from '@playwright/test';
import { draftSteps, publishCourse, saveCourse } from '../../helpers/course.js';

/** De schermbreedtes waarop de topbar gemeten wordt (FR-005). */
export const WIDTHS = [1024, 1280, 1440, 1920];

/**
 * De hoogte van de topbar vóór spec 020 (gemeten op 23 december 2026), per geval en schermbreedte. Hoger mag hij
 * niet worden (FR-005, SC-005).
 */
export const BASELINE_HEIGHTS = {
  draftShort: { 1024: 105, 1280: 105, 1440: 57, 1920: 57 },
  draftLong: { 1024: 105.4, 1280: 105, 1440: 105, 1920: 57 },
  changedLong: { 1024: 151.1, 1280: 105.5, 1440: 105.1, 1920: 105.1 },
  changedShort: { 1024: 105.5, 1280: 105.1, 1440: 105.1, 1920: 57.1 },
};

/** Een cursusnaam van precies 5 of 255 tekens. */
export const SHORT_NAME = 'Zwem1';
export const LONG_NAME = 'Reddend zwemmen voor beginners '.repeat(9).slice(0, 254) + 'x';

/** Geeft de cursus een andere naam via de API en geeft het opgeslagen concept terug. */
export async function renameCourse(api, course, name) {
  const current = await (await api.get(`/api/organisation/courses/${course.id}`)).json();
  return saveCourse(api, { ...current, id: course.id, name }, draftSteps(current));
}

/** Publiceert de cursus en slaat daarna een wijziging op: status "gepubliceerd met wijzigingen". */
export async function publishWithChanges(api, course, name) {
  await publishCourse(api, course.id);
  const current = await (await api.get(`/api/organisation/courses/${course.id}`)).json();
  return saveCourse(api, { ...current, id: course.id, name, description: 'Gewijzigd na publiceren' }, draftSteps(current));
}

/** De plek en grootte van de topbar en van elk onderdeel erin (zonder de melding na opslaan). */
export async function measureBar(page) {
  return page.evaluate(async () => {
    // Een lettertype dat nog laadt, verandert de breedte van teksten.
    await document.fonts.ready;
    const bar = document.querySelector('header.bar');
    const parts = [...bar.querySelectorAll(':scope .left > *, :scope .right > *')].filter((el) => el.dataset.test !== 'saved-flash');
    const box = (el) => {
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height };
    };
    return {
      bar: box(bar),
      parts: parts.map((el) => ({ name: el.dataset.test || el.title || el.className || el.tagName, ...box(el) })),
    };
  });
}

/** Elk onderdeel binnen 1 px op zijn plek, en de topbar even hoog. */
export function expectSameBar(before, after, label) {
  expect.soft(Math.abs(after.bar.h - before.bar.h), `${label}: hoogte`).toBeLessThanOrEqual(1);
  expect(after.parts.length, `${label}: aantal onderdelen`).toBe(before.parts.length);
  before.parts.forEach((part, i) => {
    for (const key of ['x', 'y', 'w', 'h']) {
      expect.soft(Math.abs(after.parts[i][key] - part[key]), `${label}: ${part.name} ${key}`).toBeLessThanOrEqual(1);
    }
  });
}
