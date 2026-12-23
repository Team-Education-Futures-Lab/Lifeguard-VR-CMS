# Research: Videobibliotheek: slepen, uploaden en aanpassen op de card

**Feature**: [spec.md](spec.md) | **Date**: 2026-12-23

Alle keuzes gaan uit van de bestaande code. Er zijn geen open vragen en geen nieuwe dependencies.

## Huidige werking

| Onderdeel | Nu |
|---|---|
| Uploads | `stores/uploads.js` doet alles: wachtrij (standaard 1 tegelijk), hervatten, opnieuw proberen, annuleren. De store leeft zolang de app open is en kent geen pagina's. |
| Venster | `UploadDialog.vue` wordt al door de videobibliotheek en de cursuseditor gebruikt, maar beide hangen zelf een bestandskiezer en venster op via `lib/uploadFlow.js`. |
| Voortgang | `UploadIndicator.vue` staat één keer in `OrganisationLayout.vue`. De regels in de editor (`UploadRows.vue`) zijn een tweede versie van dezelfde regels. |
| Weigering door de server | Ook als losse melding: `UploadRejectedDialog.vue` met `rejections` in de store. |
| Card | Staat los in `VideosView.vue`. Een klik opent `VideoDetailsDialog.vue`, met daarin "Wijzigen". |
| Beschikbaarheid | `lib/availability.js` heeft naam, kleur en icoon. `AvailabilityButton.vue` (editor) heeft het keuzemenu en `CourseAvailabilityDialog.vue` de vragen erna. Video's gebruiken nog radiobuttons met oude namen. |
| Rechten | De server bepaalt alles uit de sessie: zien via `visibleVideosQuery`, wijzigen en verwijderen via `findOwnVisible` (404 als onzichtbaar, 403 als van een ander). Alleen de eigenaar krijgt `visibility` en de gekozen organisaties terug. |
| Wijzigen | `PATCH /videos/:id` neemt elk veld los aan en laat de andere velden met rust. |

## R1. Eén uploader voor het hele CMS

**Decision**: een nieuw `components/VideoUploader.vue` staat één keer in `OrganisationLayout.vue`, naast het voortgangsvenster.
Het bevat de verborgen bestandskiezer en het venster "Video toevoegen". Elke plek roept alleen de store aan:
`uploads.chooseFiles()` (kiezer openen) of `uploads.offerFiles(files)` (gesleepte bestanden). `lib/uploadFlow.js`, de
bestandskiezer in `VideosView.vue` en die in `Inspector.vue` vervallen.

**Rationale**: FR-022 en FR-023 vragen één geheel. Nu is het venster gedeeld maar de aansluiting dubbel. Op layoutniveau
overleeft het venster ook dat een nieuw blok bij de eerste keer bewaren opnieuw wordt opgebouwd; daarvoor stond het in de
editor nu in `Inspector.vue`. De store heeft met `registerFilePicker` al zo'n koppeling; die wordt breder. De aanroep blijft
rechtstreeks, zodat de browser de kiezer als gevolg van een klik ziet.

**Alternatives considered**: per pagina een `VideoUploader` plaatsen (weer twee aansluitingen, plus een derde voor de ronde
knop); de gekozen bestanden in de store zetten (File-objecten horen niet in Vue-proxies).

## R2. Venster met een stap per video

**Decision**: `UploadDialog.vue` houdt de lijst met nog niet gestarte video's en toont alleen de eerste. "Uploaden" geeft die
ene video door aan `uploads.addFiles([entry])` en haalt hem uit de lijst. Teller: nummer = aantal gestart + 1, totaal = aantal
gestart + aantal over. De teller staat er alleen bij een totaal van meer dan 1. Alle bestanden worden direct bij het openen
gecontroleerd, zodat latere stappen meestal al klaar zijn.

- **Begin op Privé**: `defaultVisibility` van de server wordt hier niet meer gebruikt. Het venster stuurt de keuze altijd mee.
  De serverinstelling blijft de terugval voor een upload zonder keuze.
- **Dubbelklik**: de tweede klik van een dubbelklik, of Enter ingedrukt houden, zou de volgende video ongezien starten. Klikken
  met `event.detail > 1` en herhaalde Enter-toetsen tellen daarom niet.
- **Volgorde van velden**: naam, beschikbaarheid, beschrijving. Het keuzemenu heeft zo ruimte onder zich; het venster knipt af
  wat eruit steekt.

**Alternatives considered**: vrij heen en weer door de stappen (een gestarte video is niet meer te wijzigen); pas na de laatste
stap alles starten (de spec wil dat elke video meteen begint).

## R3. Slepen

**Decision**: een nieuw `lib/fileDrop.js` met luisteraars op het hele venster zolang de videobibliotheek open is.
`dragover` met bestanden wordt altijd tegengehouden, zodat de browser het bestand nooit opent. Boven het sleepvlak is het effect
"kopiëren", erbuiten "geen". Het slepen eindigt bij loslaten of als de muis het venster verlaat (`relatedTarget` is dan leeg).
Is er een venster open (`modalOpen()`), dan doet het vlak niets. Mappen zijn te herkennen met `webkitGetAsEntry()`. Thumbnails
krijgen `draggable="false"`, zodat het slepen van een beeld van de pagina zelf niet als bestand telt.

**Rationale**: de browser biedt alles al; een bibliotheek is niet nodig. Tellen van `dragenter` en `dragleave` gaat mis bij
geneste elementen.

## R4. Geweigerde bestanden

**Decision**: de store krijgt `refusals`: bestandsnaam en reden. `offerFiles` splitst de selectie: niet `.mp4` of een map gaat
naar `refusals`, de rest naar het venster. Een klein `UploadRefusals.vue` toont de lijst boven in het venster, en zonder
venster in het sleepvlak of bij de uploadknop van het videoblok. Een volgende keuze of "Sluiten" maakt de lijst leeg.
Grootte, codec en resolutie blijven een fout in de stap zelf, met de bestaande `checkVideo` en `videoMessage`.

**Rationale**: dezelfde lijst en teksten op beide plekken, zonder nog een venster.

## R5. Voortgangsvenster

**Decision**: `UploadIndicator.vue` houdt één toestand, open of dicht.

- **Open** als de gebruiker een upload toevoegt (nieuw `addedByUserCount`) of als er een mislukt (nieuw `failedCount`).
  `noticeCount` vervalt. Een wachtende upload die vanzelf begint, opent het venster niet: de gebruiker kan het gesloten hebben.
- **Dicht** door de gebruiker, of 5 seconden nadat elke regel in de lijst "gelukt" is. Gelukte regels gaan dan uit de lijst.
  Een nieuwe upload stopt het aftellen. Een mislukte upload (`rejected`, `expired`) houdt het venster open.
- **Plek**: onder de laag van een venster (z-index 40 tegenover 50), dus het bedekt "Video toevoegen" nooit. In de editor schuift
  het naast de sidebar, zodat de videolijst en "Verwijderen" vrij blijven.
- **Schermlezer**: een vast aanwezig meldvak noemt alleen veranderingen van toestand. Nu staat `aria-live` om de hele lijst en
  wordt elk procent voorgelezen.

`UploadRejectedDialog.vue` en `rejections` vervallen; de reden staat in de regel. Het rondje en de korte animatie blijven.

**Regels**: `UploadRows.vue` gaat van `editor/` naar `components/` en wordt door het voortgangsvenster én de videolijst gebruikt.
Alleen het voortgangsvenster meldt aan schermlezers, anders klinkt alles twee keer.

## R6. Beschikbaarheid

**Decision**: de onderdelen van de editor worden algemeen.

| Nieuw | Komt uit | Gebruikt door |
|---|---|---|
| `components/AvailabilityMenu.vue` | knop en menu van `AvailabilityButton.vue`; met `iconOnly` en `selectiveDisabled` | editor, venster "Video toevoegen", card |
| `components/AvailabilityDialog.vue` | `CourseAvailabilityDialog.vue`, met `subject` 'video' of 'course' | editor, card |

`AvailabilityButton.vue` blijft als dunne laag voor wat alleen bij een cursus hoort (kopie niet delen, bezig met publiceren). De
lijst met organisaties is `AvailabilityPicker.vue` met `organisations-only`, dat al bestaat.

**Card**: na een keuze worden de actuele gegevens (`getVideo`) en de organisaties opgehaald. Daarna doet `AvailabilityDialog` wat
het voor cursussen al doet: direct bewaren, organisaties vragen, of eerst bevestigen als iemand toegang verliest.

**Fout voorkomen**: het oude videovenster ging bij een mislukte lijst met organisaties uit van "geen organisaties". Beperken ging
dan zonder waarschuwing door. Nu stopt de wijziging met een melding.

**Alternatives considered**: `<select>` (kan geen iconen en kleuren tonen); een eigen dialoog voor video's (kopie van bestaande
regels).

## R7. Aanpassen op de card

**Decision**: een nieuw `components/InlineTextField.vue` voor één tekst: afgekapt tonen, bij klikken aanpassen, bewaren bij
verlaten. Het weet niets van video's; het krijgt `value`, `max`, `label` en `save(text)`.

- **Volgorde van bewaren**: `lib/autosave.js` (feature 021) zorgt dat verzoeken na elkaar gaan. Alleen `flush()` is nodig, geen
  vertraging. Alleen bevestigde tekst telt als te bewaren, niet wat iemand nog typt.
- **Per veld**: elk veld stuurt alleen zichzelf naar de bestaande `PATCH`. Zo overschrijft een titel nooit de beschrijving of
  beschikbaarheid van een collega.
- **Lengte**: `lib/textLength.js`, dezelfde telling als de server.
- **Hoogte**: het veld ligt tijdens het aanpassen over de card heen (absoluut geplaatst) en groeit mee met de tekst. Andere cards
  verschuiven niet.
- **Alleen lezen**: bij video's van anderen wordt een afgekapte tekst een knop die de hele tekst op dezelfde plek toont. Past de
  tekst, dan is het gewone tekst.
- **Verlaten**: bij een andere pagina wordt nog bewaard; mislukt dat, dan volgt een korte melding. Bij sluiten van het tabblad
  waarschuwt de browser zolang er iets niet bewaard is.

**Alternatives considered**: `contenteditable` (plakken met opmaak, slechte toegankelijkheid); bewaren tijdens het typen (dan kan
Escape niets meer terugdraaien).

## R8. Lijst blijft rustig

**Decision**: `VideosView.vue` werkt na een wijziging de video in de lijst zelf bij met het antwoord van de server, zonder alles
opnieuw te laden. Zolang een card wordt aangepast, blijft de volgorde staan. Na het bewaren gaat de card naar zijn plek; de focus
gaat mee, want de browser verliest die als een element verhuist. Een lijst die is opgevraagd vóór een wijziging, wordt genegeerd en
opnieuw opgevraagd.

Na verwijderen gaat de focus naar de volgende card, anders de vorige, anders de knop in het sleepvlak.

**Sorteren**: "Nieuwste eerst" en "Oudste eerst" vervallen, `name-asc` wordt standaard. De beheeromgeving en de cursusbibliotheek
hebben eigen sorteerlijsten en veranderen niet. De videolijst in de editor volgt de volgorde van de server (nieuwste eerst) en
blijft gelijk: daar staat een net geüploade video handig bovenaan.

## R9. De card en de latere cursuscard

**Decision**: een nieuw `components/VideoCard.vue` dat niets van de pagina weet, zoals `CourseCard.vue`. Alles wat een cursuscard
later ook nodig heeft, zit in losse onderdelen: `InlineTextField`, `AvailabilityMenu` en `AvailabilityDialog`. De bewaarfuncties
komen van buiten.

**Rationale**: `CourseCard.vue` heeft nu een ander uiterlijk en andere gegevens (logo, status, aantallen). Een gedeelde
buitenkant zou nu gokwerk zijn; gedeelde onderdelen geven hetzelfde gedrag.

## R10. Namen

**Decision**: alle schermen halen de naam uit `AVAILABILITY_STATUS` in `lib/availability.js`. De losse lijsten in `VideosView`,
`AvailabilityPicker`, `publication.js` (`AVAILABILITY_LABEL`), `adminVideoFilters.js`, `AdminVideoDialog` en `ActionLogView`
vervallen. Het logboek bewaart de technische waarde, dus oude regels krijgen vanzelf de nieuwe naam. Op de server veranderen drie
teksten. Zie [contracts/ui.md](contracts/ui.md) § 8.

## R11. Server en datamodel

**Decision**: geen nieuwe route, geen migratie, geen wijziging in het ERD of het contract met de Quest-app. De bestaande tests voor
rechten (`videoEdit`, `videoDelete`, `videoVisibility`) dekken FR-043; ze blijven ongewijzigd slagen, op teksten na.

**Alternatives considered**: de gekozen organisaties al in de lijst meesturen (meer gegevens bij elk laden, terwijl ze alleen na een
klik nodig zijn).
