// Hulpfuncties voor de tests van spec 023.
import { uniqueName } from '../../helpers/admin.js';
import { videoFixture } from '../../helpers/video-upload.js';

/** Een nieuwe organisatie met een open pagina (nog zonder adres). */
export async function newOrganisation(t, browser, tag) {
  const org = await t.organisation({ name: uniqueName(`E2E-023-${tag}`) });
  return { org, page: await t.pageAs(browser, org.loginCode) };
}

/** Zegt of `locator` helemaal binnen de breedte van het venster staat. */
export async function insideScreen(page, locator) {
  const box = await locator.boundingBox();
  return box.x >= 0 && box.x + box.width <= page.viewportSize().width;
}

/** Zegt of twee zichtbare elementen elkaar raken. */
export async function overlaps(a, b) {
  const [p, q] = [await a.boundingBox(), await b.boundingBox()];
  return p.x < q.x + q.width && q.x < p.x + p.width && p.y < q.y + q.height && q.y < p.y + p.height;
}

/**
 * Sleept echte bestanden van schijf naar het midden van een element, met de sleepgebeurtenissen van Chromium zelf.
 * Geeft { drop() } terug, zodat de test kan kijken wat er tijdens het slepen te zien is.
 */
export async function dragFiles(page, target, fileNames) {
  const cdp = await page.context().newCDPSession(page);
  const box = await target.boundingBox();
  const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const data = { items: [], files: fileNames.map(videoFixture), dragOperationsMask: 1 };
  const send = (type) => cdp.send('Input.dispatchDragEvent', { type, ...at, data });
  await send('dragEnter');
  await send('dragOver');
  return { drop: () => send('drop') };
}

/** Laat de server elke upload weigeren met deze melding. */
export const refuseUploads = (page, message) =>
  page.route('**/api/organisation/video-uploads**', (route) =>
    route.fulfill({ status: 422, contentType: 'application/json', body: JSON.stringify({ error: { code: 'video_unreadable', message } }) }),
  );
