# Research: Eén cursusbibliotheek

**Feature**: [spec.md](spec.md) | **Plan**: [plan.md](plan.md) | **Datum**: 2026-12-08

Er waren geen NEEDS CLARIFICATION-punten meer na `/speckit-clarify`. Hieronder de ontwerpkeuzes.

## R1 – Eén pagina, drie tabbladen als eigen onderdelen

- **Decision**: `CourseLibraryView.vue` wordt een schil met de kop, de tabbladen en de vensters die
  tabbladen overstijgen. Elk tabblad is een eigen onderdeel in `frontend/src/library/`:
  `MyCoursesTab.vue` (de huidige inhoud van `CoursesView.vue` voor eigen cursussen, met "Nieuwe cursus"),
  `TakenOverTab.vue` (het deel "Overgenomen cursussen" van `CoursesView.vue`, met `TakenOverCourseDialog`)
  en `DiscoverTab.vue` (de huidige `CourseLibraryView.vue`, met `CourseLibraryDetailsDialog`).
  `CoursesView.vue` verdwijnt.
- **Rationale**: de bestaande code verhuist bijna één op één; elk tabblad blijft afzonderlijk te testen.
  `views/` blijft voor routes, de onderdelen van één pagina staan bij elkaar (zoals `editor/`).
- **Alternatives considered**: alles in één bestand (te groot, ±600 regels); drie routes
  `/course-library/mine` enz. (zie R2).

## R2 – Tabblad in de query, oude routes doorsturen

- **Decision**: het tabblad staat in de query: `/course-library?tab=mine|taken-over|discover` (Engels,
  constitution VI). Wisselen doet `router.push` met de nieuwe query (een stap in de geschiedenis,
  FR-009). Een onbekende of ontbrekende waarde: het onthouden tabblad (R6), anders `mine`, met
  `router.replace` zodat de link klopt. De route `/courses` wordt `redirect: { path: '/course-library',
  query: { tab: 'mine' } }`; `/courses/:id` (editor) blijft. De startroute `''` en de standaarden na
  inloggen (`router.js` regel 74, `LoginView.vue`) gaan naar `/course-library`.
- **Rationale**: één route houdt de pagina gemonteerd bij wisselen van tabblad; de lijsten worden dan
  niet opnieuw geladen en de aantallen blijven staan. Een query is ook bruikbaar in een link vanuit een
  melding.
- **Alternatives considered**: kindroutes per tabblad (de pagina wordt bij elke wissel opnieuw opgebouwd
  tenzij met `keep-alive`; meer router-code voor hetzelfde); alleen een interne toestand zonder link
  (voldoet niet aan FR-009).

## R3 – Laden en aantallen

- **Decision**: bij het openen laadt de schil de drie bronnen tegelijk: `listCourses()` (mijn cursussen),
  `references.load()` (overgenomen, bestaande store) en `listLibraryCourses()` (ontdekken). Elke bron heeft
  een eigen toestand `loading | ready | error`; een fout in één bron raakt de andere niet. Het aantal
  staat achter de naam zodra die bron klaar is; bij een fout geen aantal. "Ontdekken" toont alleen
  `!course.owner.isOwn`.
- **Rationale**: de aantallen moeten direct zichtbaar zijn (SC-002); de drie verzoeken bestaan al en zijn
  onafhankelijk. Het filteren van eigen cursussen in de browser laat de API ongewijzigd (andere clients,
  bestaande tests).
- **Alternatives considered**: alleen het open tabblad laden (geen aantallen zonder extra verzoek); een
  nieuwe API die alles in één keer geeft (meer werk, geen winst).

## R4 – De kaart in "Ontdekken"

- **Decision**: `lib/courseCard.js` krijgt `fromLibraryCourse(course)`: soort `shared`, herkomst
  "Gedeeld door <organisatie>", icoon `globe` (bestaat al), thumbnail, logo van de eigenaar,
  tellers. De status in de kaart: "Op de Quest: versie N · datum". "Al overgenomen" en "Bekijken" staan in
  de statuskolom (slot `status`). De API van de bibliotheek krijgt daarvoor `owner.logoUrl` (zelfde
  regel als spec 015: `OrganisationStyle.logoImage` via `leftJoin`, `null` zonder logo) en
  `videoStepCount`/`questionStepCount` van de live versie (geteld op `stepType`, net als spec 015 R4).
  `stepCount` en `videoCount` blijven bestaan voor het venster.
- **Rationale**: dezelfde kaart overal (FR-012) vraagt dezelfde gegevens; de join en de telling kosten geen
  extra query (de inhoud van de live versies wordt al geladen).
- **Alternatives considered**: logo's los ophalen per organisatie (N verzoeken); de bestaande `videoCount`
  gebruiken (telt unieke video's, niet videostappen; zou afwijken van de andere kaarten).

## R5 – "Al overgenomen" en "Bekijken"

- **Decision**: "Al overgenomen" komt uit het bestaande veld `takenOver` van de bibliotheek, bijgewerkt na
  "Toevoegen" (`markAdded`) én na verwijderen van een verwijzing (de store `courseReferences` is de bron:
  `takenOver = references.some(r => r.courseId === course.id)`). "Bekijken" doet
  `router.push({ path: '/course-library', query: { tab: 'taken-over', open: courseId } })`; `TakenOverTab`
  opent bij `open` het venster van die verwijzing en haalt `open` weg met `router.replace`. De bestaande
  link "Bekijken bij mijn cursussen" in `CourseLibraryDetailsDialog` gaat naar hetzelfde adres en heet
  "Bekijken".
- **Rationale**: één bron van waarheid voor wat overgenomen is, ook na overnemen of verwijderen zonder
  herladen (FR-011); de link werkt ook als bladwijzer.
- **Alternatives considered**: een gedeeld event tussen tabbladen (breekbaar); alleen het tabblad wisselen
  zonder venster (de spec vraagt het venster te openen).

## R6 – Onthouden tijdens de sessie

- **Decision**: een Pinia-store `courseLibraryView` met `lastTab` en per tabblad `{ query, videoMode,
  status, owner, sort }`, bewaard in `sessionStorage` onder een sleutel met het id van de organisatie
  (`courseLibrary:<organisationId>`). `auth.logout()` en een nieuwe login wissen hem. Een `tab` in de link
  wint (FR-024).
- **Rationale**: `sessionStorage` hoort bij één browsertabblad en verdwijnt bij sluiten; dat is precies de
  sessie uit de spec. De sleutel met het organisatie-id voorkomt dat een andere organisatie in hetzelfde
  tabblad de filters erft.
- **Alternatives considered**: alleen in het geheugen (weg na herladen); `localStorage` (blijft na
  uitloggen, strijdig met FR-024); filters in de link (lange, rommelige links; de spec vraagt alleen het
  tabblad in de link).

## R7 – Zoeken en filters per tabblad

- **Decision**: `lib/courseLibrary.js` wordt algemener: `filterCourses(items, { query, videoMode, status,
  ownerId }, { searchOwner })` werkt op kaartobjecten plus een paar ruwe velden; elk tabblad kiest welke
  filters het toont. Statusfilter in "Mijn cursussen": `draft` (Concept), `published` (gepubliceerd
  zonder wijzigingen), `changed` (gepubliceerd met wijzigingen), met dezelfde regel als `statusLabel` in
  `lib/publication.js`. Het organisatiefilter (chip) bestaat al in de bibliotheek en komt ook in
  "Overgenomen"; klikken op de eigenaar op de kaart zet het (FR-014). De keuze "Alle / Eigen / Van andere
  organisaties" verdwijnt. Boven een gefilterde lijst "N van M cursussen" (`aria-live="polite"`).
- **Rationale**: één filterfunctie voor drie lijsten; de huidige bibliotheekfilters blijven werken.
- **Alternatives considered**: per tabblad eigen code (dubbel); filteren in de API (spec: alles in de
  browser, zoals nu).

## R8 – Teller van meldingen

- **Decision**: de teller (`data-test="notice-count"`, `noticeCountLabel`) verhuist in
  `OrganisationLayout.vue` van "Cursussen" naar "Cursusbibliotheek". Het tabblad "Overgenomen" toont
  dezelfde `references.noticeCount` (`data-test="tab-notice-count"`). Beide lezen dezelfde store, dus ze
  zijn altijd gelijk (FR-021).
- **Rationale**: de bestaande store en tekst blijven; geen nieuwe logica.

## R9 – Menubalk en menuknop

- **Decision**: in `OrganisationLayout.vue` labels "Cursusbibliotheek", "Videobibliotheek" (kop van
  `VideosView.vue` ook). "Cursusbibliotheek" is actief bij `/course-library` en `/courses/…` (FR-002).
  Tot 900 px: de `nav` en "Uitloggen" verdwijnen uit de balk; een knop met een nieuw icoon `menu` (drie streepjes, toegevoegd aan `Icon.vue`)
  (`aria-label="Menu"`, `aria-expanded`, `aria-controls`) klapt een paneel onder de balk open met de vier
  links en "Uitloggen" onder elkaar. Sluiten bij een keuze (route-wissel), Escape (focus terug naar de
  knop), klik buiten het paneel of opnieuw op de knop. De teller staat in de balk naast de knop en in het
  paneel. De naam van de organisatie kapt af met een beletselteken. Breder dan 900 px: zoals nu.
- **Rationale**: keuze A uit de clarify; 900 px is dezelfde grens als de kaart (spec 015). Een
  disclosure-knop met links (geen `role="menu"`) is het eenvoudigste toegankelijke patroon voor een
  navigatie.
- **Alternatives considered**: `role="menu"` met pijltjestoetsen (zwaarder, past bij applicatiemenu's, niet
  bij navigatie); afbreken naar een tweede regel (afgewezen in de clarify).

## R10 – Tabbladen toegankelijk

- **Decision**: `role="tablist"` met drie `role="tab"`-knoppen (`aria-selected`, `aria-controls`,
  `tabindex` 0/-1, pijl links/rechts, Home/End) en één `role="tabpanel"`. De toegankelijke naam bevat het
  aantal ("Mijn cursussen, 3 cursussen"); de teller op "Overgenomen" heeft de bestaande tekst voor
  schermlezers. Op 375 px staan de drie tabbladen naast elkaar met kortere letters; past het niet, dan
  scrollt alleen de tabbalk horizontaal binnen de pagina (geen paginabrede scroll).
- **Rationale**: WAI-ARIA tabs-patroon (FR-027); de aantallen zijn kort genoeg voor 375 px.

## R11 – Wie nam een eigen gedeelde cursus over? (gevonden tijdens het plan)

- **Decision**: nu ziet de eigenaar alleen in het venster van zijn eigen cursus in de cursusbibliotheek
  welke organisaties die overnamen (spec 010 FR-019, `details-receivers`). Omdat eigen cursussen niet meer
  in "Ontdekken" staan (clarify), verhuist dit naar de kaart in "Mijn cursussen" (spec FR-031): een extra meta-item
  "Overgenomen door N organisatie(s)" (`data-test="course-receivers"`) met de namen in `title` en
  `aria-label`. `listCourses` geeft daarvoor naast `receiverCount` ook `receivers: [{ id, name }]` (de
  gegevens worden al opgehaald). Het venster `CourseLibraryDetailsDialog` houdt de code voor eigen
  cursussen niet meer nodig; die wordt weggehaald.
- **Rationale**: zonder dit verdwijnt een bestaande functie (FR-029). De kaart heeft er ruimte voor in
  de meta-regel; geen extra verzoek.
- **Alternatives considered**: in de editor tonen (dieper weg, buiten de scope "editor niet wijzigen");
  eigen cursussen toch in "Ontdekken" (strijdig met de clarify).

## R12 – Tests

- **Decision**: frontendtests van `courses-view.test.js` en `course-library-view.test.js` verhuizen naar
  tests per tabblad en een test van de schil. E2e: de helpers `openCourseLibrary`, `takenOverRow`,
  `libraryCard` in `e2e/helpers/` gaan naar de nieuwe plek (tabblad), zodat de specs van 004, 006,
  009–012 en 015 zo min mogelijk veranderen; `page.goto('/courses')` blijft werken via de redirect.
  Selectors die verdwijnen (`ownership-*`, `course-added`, `details-receivers`) worden in die tests
  vervangen door het nieuwe gedrag. Nieuwe e2e in `e2e/tests/016-unified-course-library/`.
- **Rationale**: FR-030: het geteste gedrag blijft, alleen de weg ernaartoe verandert.
