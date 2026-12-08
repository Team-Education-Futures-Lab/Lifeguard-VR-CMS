// Hulpfuncties voor de tests van spec 016 (één cursusbibliotheek met tabbladen).
import { uniqueName } from '../../helpers/admin.js';
import { createCompleteCourse, createCourse, publishCourse } from '../../helpers/course.js';
import { shareCourse } from '../../helpers/sharing.js';
import { addReference } from '../../helpers/references.js';

/** Een nieuwe organisatie met een gepubliceerde cursus met video's, algemeen gedeeld. */
export async function sharedCourse(t, browser, tag) {
  const shared = await createCompleteCourse(t, browser, tag);
  await publishCourse(shared.api, shared.course.id);
  await shareCourse(shared.api, shared.course.id, { visibility: 'public' });
  return shared;
}

/**
 * Organisatie B met één eigen cursus (`own`), één overgenomen cursus (`taken`, van A) en een gedeelde cursus
 * van C die B nog niet heeft (`other`). Geeft ook een pagina als B.
 */
export async function libraryOfB(t, browser, tag) {
  const taken = await sharedCourse(t, browser, `016-${tag}-a`);
  const other = await sharedCourse(t, browser, `016-${tag}-c`);
  const b = await t.organisation({ name: uniqueName(`E2E-016-${tag}-B`) });
  const api = await t.login(b.loginCode);
  await addReference(api, taken.course.id);
  const own = await createCourse(api, { name: uniqueName(`016-${tag} eigen`), description: 'Een eigen cursus over redden.' });
  const page = await t.pageAs(browser, b.loginCode);
  return { b, api, page, taken, other, own };
}

/** Het getal op een tabblad. */
export const tabCount = (page, tab) => page.locator(`[data-test="tab-${tab}"] [data-test="tab-count"]`);
