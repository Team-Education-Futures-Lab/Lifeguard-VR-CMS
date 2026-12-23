# UI-contract: videobeheer door de beheerder

> **Gewijzigd in spec 023** ([../../023-video-library-cards/contracts/ui.md](../../023-video-library-cards/contracts/ui.md)) §8:
> in de lijst, het venster en het logboek heet de beschikbaarheid Privé, Selectief en Publiek.

> **Gewijzigd door spec 026** ([../../026-manual-check-improvements/contracts/ui.md](../../026-manual-check-improvements/contracts/ui.md)) §7:
> op die plekken staat de beschikbaarheid met hetzelfde icoon en dezelfde kleur als bij de organisaties. Extra gegevens staan
> als tekst achter de badge. De lijst bestaat uit dezelfde kaarten als de videobibliotheek, waarop de beheerder alles wijzigt;
> het deel "Wijzigen" van het venster is vervallen.

Alle teksten zijn Nederlands en eenvoudig (NFR-03). Opmaak van duur (uu:mm:ss), grootte (MB of GB,
één decimaal) en datum zoals in de videobibliotheek van organisaties (`lib/format.js`). De stijl
volgt de bestaande beheeromgeving (`AdminLayout.vue`).

## Navigatie

- `AdminLayout.vue`: links "Organisaties", **"Video's"** (nieuw, `/admin/videos`), "Logboek".
- Route `/admin/videos` vraagt de rol `admin`, zoals de andere beheerpagina's (router).

## Pagina "Video's" (`AdminVideosView.vue`)

### Opslagruimte (bovenaan, FR-015 – FR-017)

- Kop "Opslagruimte".
- Balk: gebruikt t.o.v. totaal; daaronder "<gebruikt> GB gebruikt van <totaal> GB · <vrij> GB vrij".
- Regel: "Video's: <grootte actieve video's> GB · Verwijderd, nog op de server: <grootte> GB".
- `status: "low"`: waarschuwing (oranje) "Er is weinig opslagruimte. Organisaties kunnen straks
  geen grote video's meer uploaden."
- `status: "full"`: waarschuwing (rood) "De opslag is vol. Organisaties kunnen geen nieuwe video's
  uploaden."
- `storage: null`: "Opslagruimte kon niet worden gelezen" (grijs); de rest werkt.

### Zoeken, filteren, sorteren (FR-005, FR-006, FR-020)

- Zoekveld "Zoek op naam, beschrijving of organisatie" (deel van een woord, geen verschil in
  hoofdletters).
- Filter **Eigenaar**: "Alle organisaties" + elke organisatie die in de lijst voorkomt (verwijderde
  met "(verwijderd)").
- Filter **Soort video**: "Alle", "360°", "Plat".
- Filter **Gebruik**: "Alle", "Niet in gebruik".
- Schakelaar **"Verwijderd, nog op de server"** (standaard uit). Aan: de lijst toont alleen
  `deletedHeldVideos`; de andere filters en zoeken werken ook daarop; het filter "Gebruik" is dan
  uitgeschakeld.
- Sorteren: "Nieuwste eerst" (standaard), "Oudste eerst", "Naam A–Z", "Naam Z–A", "Eigenaar A–Z",
  "Langste eerst", "Kortste eerst", "Grootste eerst", "Kleinste eerst", "Meest gebruikt", "Minst
  gebruikt". Met de schakelaar aan is "Nieuwste eerst" de verwijderdatum.
- Geen resultaat: "Geen video's gevonden" met knop "Filters wissen" (wist zoekterm, filters en de
  schakelaar).
- Teller boven de lijst: "<aantal> video's".

### Lijst (FR-003, FR-021)

Eén kaart per video, zonder pagina's (indeling gewijzigd door spec 026 §7):
- thumbnail; naam; beschrijving ingekort (eerste regel, niets bij geen beschrijving);
- `VideoModePill` ("360°"/"Plat");
- eigenaar, met label "Organisatie verwijderd" als `owner.deleted`;
- duur · grootte · "Geüpload op <datum>";
- beschikbaarheid: "Algemeen beschikbaar" / "Selectief beschikbaar (<n> organisaties)" / "Alleen
  eigen organisatie";
- gebruik: "In <n> cursussen" / "In 1 cursus" / "Niet in gebruik" (grijs), bij een actieve video
  aangevuld met "(gepubliceerd)" als alle cursussen hem op de Quests hebben, "(concept)" als geen
  enkele, en anders "(<p> gepubliceerd)" (handmatige test 2026-12-04);
- verwijderde video: label "Verwijderd" en "Verwijderd op <datum>".

"Bekijken" op de kaart opent het venster. Naam, beschrijving en beschikbaarheid zijn op de kaart zelf te
wijzigen, en "Verwijderen" staat op de kaart (dezelfde bevestiging als in het venster; daarna toast
"Video verwijderd" en de lijst wordt herladen). Een verwijderde video die nog op de server staat, heeft
alleen "Bekijken" (gewijzigd door spec 026).

## Venster (`AdminVideoDialog.vue`, FR-007 – FR-014, FR-022, FR-023)

### Bekijken

- Titel: naam van de video. Thumbnail, volledige beschrijving (met regels), soort, eigenaar (+
  "Organisatie verwijderd"), duur, grootte, uploaddatum.
- Beschikbaarheid: "Algemeen beschikbaar" / "Selectief beschikbaar: <namen>" / "Alleen eigen
  organisatie (<eigenaar>)". Selectief zonder actieve organisaties: "Selectief beschikbaar: geen
  organisaties meer gekozen. Alleen de eigenaar ziet deze video."
- Bij een video van een verwijderde organisatie staat onder de beschikbaarheid (grijs): "Deze
  organisatie is verwijderd. Geen enkele organisatie ziet deze video.".
- Kop "Gebruikt in cursussen". Per cursus: naam · organisatie (+ "(verwijderd)" bij een
  verwijderde organisatie). Geen cursussen: "Deze video wordt in geen enkele cursus gebruikt."
  Bij een actieve video krijgt elke cursus het label "Gepubliceerd" (de video staat via deze cursus
  op de Quests) of "Concept" (alleen in het concept) (handmatige test 2026-12-04).
- Knoppen: "Verwijderen" (rood, alleen bij een actieve video) en "Sluiten".

### Verwijderde video (alleen-lezen)

- Label "Verwijderd op <datum>".
- Uitleg: "Deze video is verwijderd, maar staat nog op de server omdat de cursussen hieronder hem
  nog gebruiken. Het bestand wordt vanzelf opgeruimd zodra geen enkele cursus hem meer gebruikt."
- Cursuslijst met labels "Cursus verwijderd" en/of "Alleen in een oude versie".
- Alleen de knop "Sluiten".

### Wijzigen

Vervallen: wijzigen gaat op de kaart in de lijst, zoals in de videobibliotheek (spec 026, contracts/ui.md §7).

### Verwijderen (FR-010)

- Bevestigingsvenster, titel "Video verwijderen?", knop "Verwijderen" (rood) en "Annuleren".
- Tekst bij `courseCount = 0`: "“<naam>” van <eigenaar> verdwijnt uit de videobibliotheek van alle
  organisaties."
- Tekst bij `courseCount ≥ 1`: "“<naam>” wordt gebruikt in <n> cursussen (bij 1: "in 1 cursus").
  Hij verdwijnt uit de videobibliotheek van alle organisaties. De cursussen die hem al gebruiken,
  gaan hetzelfde om met een verwijderde video als wanneer de eigenaar hem verwijdert."
- Na verwijderen: toast "Video verwijderd"; venster dicht; lijst herladen.

### Fouten

- `404` bij openen, opslaan of verwijderen: "Deze video is niet meer beschikbaar." in het venster;
  de lijst wordt herladen (FR-014).
- Andere fouten: de `message` van de server als toast.

### Terug naar de lijst

Na sluiten: zelfde zoekterm, filters, schakelaar, sortering en scrollpositie (FR-007).

## Logboek (`ActionLogView.vue`)

- Nieuwe actieteksten: `videoUpdate` → "Video gewijzigd", `videoDelete` → "Video verwijderd".
- Kolom "Organisatie": de eigenaar van de video (bestaand gedrag).
- Het logboek is breder dan de andere pagina's (tot 1440 px) en alleen de kolom "Details" loopt
  door op een volgende regel (handmatige test 2026-12-04).
- Details:
  - `videoUpdate`: "“<videoName>”: " + per veranderd veld "naam: <oud> → <nieuw>",
    "beschrijving gewijzigd", "beschikbaarheid: <oud> → <nieuw>", "organisaties: <namen>".
  - `videoDelete`: "“<videoName>” (in <n> cursussen)" / "(niet in gebruik)".
