// Hulpfuncties voor de tests van spec 002 (videobibliotheek). Nieuw bestand.
import fs from 'node:fs';
import path from 'node:path';
import { expect } from '@playwright/test';

/** Pad naar een testvideo uit backend/tests/fixtures/videos/. Het werkpad is e2e/ bij `npx playwright test`. */
export const videoFixture = (name) => path.resolve('../backend/tests/fixtures/videos', name);

/**
 * Inloggen via het scherm in een eigen pagina (zoals in organisation-manage.spec.js).
 * Wacht tot het hoofdmenu zichtbaar is, zodat de test pas doorgaat als je echt bent ingelogd.
 * Voor een mislukte login (foutmelding verwachten) is deze helper niet bedoeld.
 */
export async function loginViaScreen(page, loginCode, password) {
  await page.goto('/login');
  await page.getByRole('textbox', { name: 'Organisatiecode' }).fill(loginCode);
  await page.getByRole('textbox', { name: 'Wachtwoord' }).fill(password);
  await page.getByRole('button', { name: 'Inloggen' }).click();
  await expect(page.getByRole('navigation', { name: 'Hoofdmenu' })).toBeVisible();
}

/**
 * Houdt alle uploadverzoeken van deze pagina vast, zodat een upload "bezig" of "wachtend" blijft staan
 * terwijl de test kijkt. Geeft een functie terug: roep die aan om de uploads los te laten.
 *
 *   const release = await holdUploads(page);
 *   // ...bestanden kiezen, uploaden, controleren wat je ziet...
 *   release();   // de uploads lopen nu door
 *
 * Roep holdUploads aan voordat je de bestanden kiest. Het pad is het tus-eindpunt van de API
 * (UPLOADS_PATH in backend/src/modules/videos/tusServer.js). Wordt release nooit aangeroepen, dan
 * hangen de verzoeken tot de browsercontext sluit; dat is geen probleem aan het eind van een test.
 */
export async function holdUploads(page) {
  let release;
  const gate = new Promise((resolve) => (release = resolve));
  await page.route('**/api/organisation/video-uploads**', async (route) => {
    await gate;
    // Is de pagina intussen gesloten, dan mag het doorsturen mislukken.
    await route.continue().catch(() => {});
  });
  return release;
}

/**
 * Start een upload en laat hem na het eerste stuk stranden, zodat de server een deel van het bestand heeft
 * (scenario 12, 13, 14, 29, 30 en 31). Er is geen groot bestand nodig: de helper vervangt in de
 * upload-instellingen het stuk van 32 MB door stukken van 8 kB, zodat een testvideo uit
 * backend/tests/fixtures/videos/ uit meerdere stukken bestaat. Het eerste PATCH-verzoek gaat door, elk volgend
 * wordt afgebroken (route.abort), alsof de verbinding wegvalt; de browser blijft dan opnieuw proberen.
 *
 * Roep dit aan nadat je bent ingelogd en nog niet op /videos bent geweest: de helper opent /videos zelf,
 * kiest het bestand en klikt op "Uploaden". Hij wacht tot het eerste verzoek is afgebroken.
 *
 * Geeft terug:
 *   percent: hoeveel procent de server heeft (afgerond naar beneden), bijvoorbeeld 42
 *   resume(): stopt met afbreken; de upload gaat bij de volgende poging verder (binnen een paar seconden)
 */
export async function startHalfUpload(page, fileName = 'valid-512x256.mp4') {
  const CHUNK = 8 * 1024;
  const file = videoFixture(fileName);
  const percent = Math.floor((CHUNK / fs.statSync(file).size) * 100);

  // Kleinere stukken: de instellingen komen van de API en bepalen de stukgrootte van de browser.
  await page.route('**/api/organisation/videos/upload-settings', async (route) => {
    const response = await route.fetch();
    const settings = await response.json();
    await route.fulfill({ response, json: { ...settings, chunkSizeBytes: CHUNK } });
  });

  // Eerste PATCH door, de rest afbreken zolang "cut" aan staat.
  let patches = 0;
  let cut = true;
  let markCut;
  const firstCut = new Promise((resolve) => (markCut = resolve));
  await page.route('**/api/organisation/video-uploads**', async (route) => {
    if (route.request().method() !== 'PATCH') return route.continue();
    patches += 1;
    if (patches > 1 && cut) {
      markCut();
      return route.abort('connectionfailed');
    }
    return route.continue();
  });

  await page.goto('/videos');
  await page.locator('[data-test="file-input"]').setInputFiles([file]);
  await uploadSteps(page, [{}]);
  await firstCut;

  return { percent, resume: () => (cut = false) };
}

/** De kaart van één video in de lijst van /videos, gevonden op (unieke) naam. */
export const card = (page, name) => page.locator('[data-test="video"]').filter({ hasText: name });

/**
 * De kaarten van eigen video's. Andere tests draaien tegelijk en kunnen een publieke video hebben, dus tel nooit
 * alle kaarten.
 */
export const ownCards = (page) => page.locator('[data-test="video"]').filter({ has: page.locator('[data-test="delete"]') });

/**
 * Een nieuwe pagina in een eigen browsercontext, ingelogd als deze organisatie (via de API, zonder het inlogscherm),
 * met /videos open. `t` is de tracker van de test (createTracker()), zodat de context na afloop wordt opgeruimd.
 */
export async function openLibraryAs(t, browser, org) {
  const page = await t.pageAs(browser, org.loginCode);
  await page.goto('/videos');
  return page;
}

/** Het venster "Video toevoegen", met één stap per video (spec 023). */
export const uploadDialog = (page) => page.getByRole('dialog', { name: 'Video toevoegen' });

/**
 * Vult de stap in die nu in het venster "Video toevoegen" staat: { name?, description?, visibility?, organisation? }.
 * `visibility` is 'public', 'selective' of 'private'; bij 'selective' geef je `organisation` (de naam van de
 * gekozen organisatie) mee. Wat je weglaat, blijft staan zoals het venster het voorstelt.
 */
export async function fillStep(page, { name, description, visibility, organisation }) {
  const dialog = uploadDialog(page);
  if (name) await dialog.locator('[data-test="entry-name"]').fill(name);
  if (description) await dialog.locator('[data-test="description"]').fill(description);
  if (visibility) {
    await dialog.locator('[data-test="availability-button"]').click();
    await dialog.locator(`[data-test="pick-${visibility}"]`).click();
  }
  if (organisation) await dialog.getByLabel(organisation, { exact: true }).check();
}

/** Loopt alle stappen van het geopende venster door: invullen en "Uploaden", tot het venster dicht is. */
export async function uploadSteps(page, videos) {
  const dialog = uploadDialog(page);
  for (const [i, v] of videos.entries()) {
    if (videos.length > 1) await expect(dialog.locator('[data-test="step"]')).toHaveText(`${i + 1} van ${videos.length}`);
    await fillStep(page, v);
    await dialog.locator('[data-test="upload-start"]').click();
  }
  await expect(dialog).toHaveCount(0);
}

/**
 * Uploadt één of meer video's vanaf /videos: [{ file, name, visibility, organisation? }] (zie fillStep). Wacht tot
 * de kaarten van alle video's in de lijst staan (en niet op de tekst in het voortgangsvenster), want pas dan zijn
 * de video's echt klaar.
 */
export async function uploadVideos(page, videos) {
  await page.locator('[data-test="file-input"]').setInputFiles(videos.map((v) => videoFixture(v.file)));
  await uploadSteps(page, videos);
  for (const v of videos) await expect(card(page, v.name)).toBeVisible({ timeout: 30_000 });
}

/** Past een tekst aan op de kaart van een video (spec 023): `field` is 'name' of 'description'. */
export async function editOnCard(page, name, field, text) {
  await card(page, name).locator(`[data-test="edit-${field}"]`).click();
  // Tijdens het typen staat de naam niet als tekst op de kaart; er is steeds maar één veld open.
  const input = page.locator(`[data-test="${field}-input"]`);
  await input.fill(text);
  await input.blur();
}

/** Kiest op de kaart van een video een beschikbaarheid: 'private', 'selective' of 'public' (spec 023). */
export async function pickOnCard(page, name, value) {
  await card(page, name).locator('[data-test="availability-button"]').click();
  await card(page, name).locator(`[data-test="pick-${value}"]`).click();
}

/** De beschikbaarheid op de kaart. Bij de beheerder staat alleen het icoon er, dus telt de naam voor schermlezers. */
export const expectAvailability = (page, name, label) =>
  expect(card(page, name).locator('[data-test="availability-button"]')).toHaveAccessibleName(new RegExp(`: ${label}, wijzigen$`));
