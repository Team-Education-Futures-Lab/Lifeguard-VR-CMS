// Hulpfuncties voor de tests van spec 015 (cursusoverzicht met kaarten).
import { uniqueName } from '../../helpers/admin.js';
import { createCompleteCourse, createCourse, publishCourse } from '../../helpers/course.js';
import { shareCourse } from '../../helpers/sharing.js';
import { addReference, copyTakenOverCourse } from '../../helpers/references.js';

/** Een nieuwe organisatie met een gepubliceerde cursus met video's, Publiek gedeeld. */
async function sharedCourse(t, browser, tag) {
  const shared = await createCompleteCourse(t, browser, tag);
  await publishCourse(shared.api, shared.course.id);
  await shareCourse(shared.api, shared.course.id, { visibility: 'public' });
  return shared;
}

/**
 * Organisatie B met de drie soorten cursussen: een overgenomen cursus van A (`shared`), een eigen kopie van een
 * cursus van een tweede organisatie (na "Aanpassen" is dat geen verwijzing meer, spec 011) en `ownCount` eigen
 * cursussen zonder gekozen video's. Geeft A, B, de API van B, een pagina als B, het id van de kopie en de namen
 * terug.
 */
export async function threeKinds(t, browser, tag, { ownCount = 1, withCopy = true } = {}) {
  const shared = await sharedCourse(t, browser, `015-${tag}`);
  const b = await t.organisation({ name: uniqueName(`E2E-015-${tag}-B`) });
  const api = await t.login(b.loginCode);
  await addReference(api, shared.course.id);
  const page = await t.pageAs(browser, b.loginCode);

  let copyId = null;
  let copyOwner = null;
  if (withCopy) {
    const original = await sharedCourse(t, browser, `015-${tag}-kopie`);
    await addReference(api, original.course.id);
    copyOwner = original.org.name;
    copyId = await copyTakenOverCourse(page, original.course.name);
  }

  const ownNames = [];
  for (let i = 0; i < ownCount; i++) {
    const own = await createCourse(api, {
      name: uniqueName(`015-${tag} eigen ${i}`),
      description: 'Een eigen cursus over veilig zwemmen bij stroming.',
    });
    ownNames.push(own.name);
  }
  return { shared, b, api, page, copyId, copyOwner, ownNames, sharedName: shared.course.name };
}

/** Een geldige PNG van 1 bij 1 pixel, als logo. */
export const ONE_PIXEL_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);
