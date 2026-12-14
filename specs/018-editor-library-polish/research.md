# Research: Kleine verbeteringen in de cursus-editor en de bibliotheken

**Feature**: [spec.md](spec.md) | **Plan**: [plan.md](plan.md) | **Datum**: 2026-12-14

De twee open vragen uit de spec zijn op 2026-12-14 beantwoord (menu bij de naam; "Gebaseerd op …" alleen
als tooltip en in dat menu). Er zijn geen NEEDS CLARIFICATION-punten meer. Hieronder de oorzaken van de
twee bugs (uit de code, nog te bevestigen in de browser) en de ontwerpkeuzes.

## R1 – Waarom een lange videonaam de editor breder maakt

- **Bevinding (code)**: de kolom van het paneel is al vast (`CanvasEditor.vue`: `minmax(0, 1fr) 360px`,
  320 px onder 1100 px), dus het paneel zelf wordt niet breder. Wat wél breder wordt, is de inhoud ervan:
  - `VideoPicker.vue` toont de naam van de gekozen video (`.current .name`) en van elke keuze
    (`.opt .name`) met `overflow-wrap: break-word`. Dat breekt een lange naam pas af als er niets anders
    meer kan, maar telt niet mee voor de minimale breedte: een naam zonder spaties maakt de
    min-content-breedte van `.current` en `.opt` net zo breed als de naam.
  - `.form` in `NodeEditForm.vue` is een grid zonder kolomdefinitie, dus met één kolom `auto`; die volgt
    de min-content-breedte van de VideoPicker. Het formulier wordt breder dan het paneel, `.side`
    (`overflow: auto`) krijgt een horizontale schuifbalk, en de knop Sluiten en "Wijzig" rechts in het
    paneel schuiven uit beeld. In de weergave "Canvas" gebeurt hetzelfde in het venster (`NodeModal`,
    480 px): de inhoud loopt rechts buiten het venster.
  - Op het canvas (`VideoNode.vue`, blok van 220 px) heeft de naam (`.t`) geen afbreekregel; een naam
    zonder spaties loopt rechts buiten het blok.
  - In de lijstweergave kapt `RouteTree.vue` de naam al af (`.lbl`), maar "Verder bij “<naam>”" (`.leaf
    .link`) niet; ook het verbindmenu (`ConnectMenu.vue`) toont namen zonder afkappen.
  - Keuzelijsten met namen (`<select>` "Daarna" en het doel van een antwoord in `NodeEditForm.vue`) zijn
    `width: 100%`; een `<select>` met een procentuele breedte telt niet mee voor de minimale breedte, dus
    die zijn waarschijnlijk niet de oorzaak. Wel tonen ze de naam afgekapt door de browser, zonder tooltip.
- **Decision**: eerst reproduceren (taak 1 van deze bug): video's met een naam van 200 tekens met en
  zonder spaties, in alle drie de weergaven en in de videokeuze, met de schermbreedtes uit SC-001; per
  plek noteren welk element breder wordt dan zijn vak. Dan één regel voor elke plek waar een videonaam
  staat:
  - een gedeelde CSS-klasse in `frontend/src/styles.css`: `.truncate` (één regel: `min-width: 0;
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap`) en `.truncate-2` (twee regels met
    `-webkit-line-clamp: 2`, `overflow-wrap: anywhere`, `min-width: 0`);
  - `title` met de volledige naam op het element dat afkapt; voor een schermlezer blijft de volledige
    tekst in de DOM staan (afkappen is alleen CSS), dus die leest de volledige naam voor (FR-003);
  - grid-kolommen die een naam bevatten krijgen `minmax(0, 1fr)` en flexkinderen `min-width: 0`.
  Plekken: VideoPicker (gekozen video en keuzes: twee regels), VideoNode (twee regels), RouteTree
  ("Verder bij …": één regel), ConnectMenu (één regel), de meldingen over een video die niet meer
  beschikbaar is (`lostNotice` in `VideoNode.vue` en `NodeEditForm.vue`, de problemen uit
  `lib/completeness.js` waar een naam in staat), en `.form` in
  `NodeEditForm.vue` (`grid-template-columns: minmax(0, 1fr)`). Bij elke plek die bij de reproductie nog
  opduikt geldt dezelfde regel.
- **Rationale**: de oorzaak is overal dezelfde (min-content van een lange naam); één paar klassen houdt
  het overal gelijk en makkelijk te controleren. Twee regels op het canvas en in de videokeuze laten meer
  van de naam zien in een smal vak, wat helpt om video's met een lange, bijna gelijke naam te
  onderscheiden; dat is nog steeds afkappen met "…" zoals de spec vraagt.
- **Alternatives considered**: `overflow-wrap: anywhere` zonder afkappen (lange namen worden dan erg hoog,
  het blok op het canvas groeit en overlapt pijlen); namen in JavaScript inkorten (de schermlezer krijgt
  dan niet de volledige naam, en het werkt niet per breedte).

## R2 – Waarom de kop verspringt bij opslaan

- **Bevinding (code, `CourseEditor.vue` `<header class="bar">`)**: de kop is een flexrij met
  `flex-wrap: wrap`; `.seg` (weergave) heeft `margin-left: auto`, `.right` staat rechts. Wat van breedte
  verandert tijdens en na opslaan:
  1. **De melding** (`.saved-flash`): leeg is hij `display: none`; na opslaan verschijnt hij met
     "Concept opgeslagen" (±140 px) of "Opgeslagen, nog 3 punten open" (±210 px), en na 2,5 s verdwijnt
     hij weer. Dat is de grootste verschuiving: alles links in `.right` schuift, en is de ruimte op, dan
     springt een deel van de kop naar een tweede regel (de kop wordt hoger, het canvas kleiner).
  2. **De knop Opslaan**: "Opslaan als concept" → "Opslaan…" → "Opgeslagen" (→ weer "Opslaan als concept"
     bij de volgende wijziging): drie breedtes.
  3. **De controlestatus** (`CompletenessStatus.vue`): "N nog te doen" (knop) ↔ "Cursus is compleet"
     (tekst met vinkje), met verschillende breedtes; verandert na opslaan als een probleem pas bij
     opslaan zichtbaar wordt, en tijdens bewerken.
  4. **Het publicatiemenu** (`PublishMenu.vue`): "Publiceren" / "Wijzigingen publiceren" ↔ "Bezig…".
  5. **Meldingen na publiceren** ("Gepubliceerd als versie 12", "Versie 3 staat weer op de VR-brillen",
     "Cursus is niet meer gepubliceerd") gebruiken dezelfde melding als 1.
- **Decision**:
  - **Melding**: neemt geen plek meer in de rij. Ze wordt absoluut gepositioneerd als klein label direct
    onder de knop Opslaan, over de bovenrand van het canvas heen (`position: absolute` binnen `.right`,
    `top: 100%`, rechts uitgelijnd, `pointer-events: none`), met dezelfde groene tekst en het vinkje. De
    `role="status"`/`aria-live` blijft op een element dat altijd in de DOM staat, zodat schermlezers de
    melding blijven voorlezen.
  - **Knop Opslaan, controlestatus en knop van het publicatiemenu**: vaste breedte zonder pixelgetallen,
    met de "gestapelde labels"-techniek: alle mogelijke labels staan in hetzelfde gridvak
    (`display: inline-grid; grid-template-areas: 'l'`), alleen het actieve is zichtbaar, de andere hebben
    `visibility: hidden` en `aria-hidden="true"`. De breedte is dan altijd die van het langste label, in
    elk lettertype. Voor de controlestatus is het langste label "99 nog te doen" naast "Cursus is
    compleet"; de knop en de tekst krijgen dezelfde hoogte (de tekst krijgt de padding van een knop).
  - **Herkomst en naam**: de naam heeft al `max-width: 340px` met afkappen; de herkomst wordt een icoon
    met vaste breedte (R5), en "Gebaseerd op …" verdwijnt als losse tekst (spec, Clarifications).
  - `flex-wrap: wrap` blijft voor smalle schermen; omdat geen enkel onderdeel nog van breedte verandert,
    verandert de indeling bij een gegeven breedte niet meer door opslaan (FR-007).
- **Rationale**: de melding is de grootste oorzaak en hoort visueel bij de knop Opslaan; door haar uit de
  rij te halen hoeft er geen lege ruimte voor gereserveerd te worden (de kop is al vol). Gestapelde
  labels werken zonder vaste pixelbreedtes en blijven kloppen als een tekst later verandert (teksten
  nalopen, aparte ronde).
- **Alternatives considered**: vaste `min-width` in pixels of `ch` (breekt bij een ander lettertype of
  een nieuwe tekst); ruimte reserveren voor de melding (maakt de kop altijd voller, tegen SC-006); de
  melding als toast onderaan het scherm (te ver weg van de knop; de docent mist hem).

## R3 – Zoeken op soort video

- **Decision**: in `frontend/src/lib/videoLibrary.js` komt `matchesVideoMode(mode, needle)`:
  - zoekwoorden per soort: `360` → `['360°', '360 graden']`, `flat` → `['plat', 'platte']`;
  - vergelijking zonder spaties en met `normalizeForSearch` aan beide kanten (`'360 °'` → `'360°'`,
    `'360 graden'` → `'360graden'`); een woord past als het de zoekterm bevat (dus ook een begin of deel:
    "pla", "graden", "360");
  - `filterVideos` en `filterCourses` (`lib/courseLibrary.js`) gebruiken het als extra "tekst" naast naam,
    beschrijving en organisatie. Voor cursussen telt `effectiveVideoMode(course.videoMode)`
    (`lib/videoMode.js`): een cursus zonder video's is 360°, net als bij het filter (FR-012). Het filter in
    `filterCourses` gaat ook `effectiveVideoMode` gebruiken in plaats van `?? '360'`, zodat beide
    dezelfde regel delen.
  - Daarmee werkt het overal waar deze functies gebruikt worden: `VideosView.vue` (`libraryView`),
    `VideoPicker.vue` (`filterVideos`), `MyCoursesTab.vue` en `TakenOverTab.vue` (`filterCourses`) en
    `DiscoverTab.vue` (`libraryView` → `filterCourses`).
- **Rationale**: twee kleine pure functies, al getest in `video-library.test.js` en
  `course-library-filters.test.js`; geen wijziging aan de server (zoeken gebeurt al in de browser,
  specs/003 R7 en specs/009 R7).
- **Alternatives considered**: de soort als zichtbare tekst ("360°"/"Plat") meenemen zoals de naam (dan
  vindt "platte" niets, en "360 graden" ook niet); zoeken op de server (onnodig, de lijsten zijn al
  compleet in de browser). Zoektermen van één letter ("a", "e") vinden nu ook alle video's van een soort;
  dat is in de praktijk al zo omdat bijna elke naam die letters bevat, en de spec accepteert het (Edge
  Cases, "pl").
- **Teksten**: de placeholder en het `aria-label` van de zoekvelden blijven gelijk (teksten nalopen is
  een aparte ronde, FR-008 en Assumptions).

## R4 – Eén bevestiging bij verwijderen, op twee plekken

- **Decision**: nieuw `frontend/src/lib/courseDelete.js`:
  - `deleteConfirmation({ name, status, visibility, receiverCount })` → `{ title, body, confirmLabel,
    danger }`, met precies de huidige tekst uit `MyCoursesTab.vue` (`remove`), inclusief
    `receiversSentence` uit `lib/courseReference.js`;
  - `confirmAndDeleteCourse(course)` → toont `confirmDialog(deleteConfirmation(course))`, roept bij
    bevestigen `deleteCourse(id)` aan, toont "Cursus verwijderd" (`toast`) en geeft `true`; bij annuleren
    `false`; bij een fout `toast(error.message)` en `false`.
  - `MyCoursesTab.vue` gebruikt het met de velden van de lijst (`status`, `visibility`, `receiverCount`);
    de editor met zijn eigen stand: `ed.publication.status`, `ed.availability.visibility`,
    `ed.receivers.length`, en `course.name` (de naam zoals in de editor, ook als die nog niet is
    opgeslagen; in de lijst is het de opgeslagen naam). Beide geven dezelfde tekst voor dezelfde stand
    (SC-005).
- **Na verwijderen in de editor**: een vlag `leaving` (zoals `reloading` nu) laat `onBeforeRouteLeave` en
  `beforeunload` de vraag over niet-opgeslagen wijzigingen overslaan (FR-017); dan `router.push({ path:
  '/course-library', query: { tab: 'mine' } })`. De cursusbibliotheek laadt bij openen de lijst opnieuw,
  dus de cursus staat er niet meer en het aantal klopt.
- **Niet tijdens opslaan of publiceren**: het menu-item is `disabled` zolang `ed.saving || ed.publishing`
  (FR-019).
- **Server**: ongewijzigd. `DELETE /api/organisation/courses/:id` doet al de zachte verwijdering met de
  regels van FR-12 (alleen eigen cursussen en kopieën; een verwijzing kan er niet mee verwijderd worden).
- **Rationale**: één functie voor tekst en verloop maakt "woord voor woord gelijk" testbaar met één
  unit-test per combinatie; de editor heeft alle benodigde gegevens al (`doc.status`, `doc.availability`,
  `doc.receivers`).
- **Alternatives considered**: een apart Vue-venster `DeleteCourseDialog.vue` (de huidige bevestiging
  gebruikt het algemene `confirmDialog`; een eigen venster geeft niets extra); de lijst opnieuw ophalen in
  de editor voor `receiverCount` (onnodig, `ed.receivers` is al actueel na publiceren en
  beschikbaarheid wijzigen).

## R5 – Het menu bij de naam

- **Decision**: nieuw `frontend/src/editor/CourseMenu.vue`, naar het patroon van `PublishMenu.vue`
  (klik buiten en Escape sluiten, `aria-haspopup="menu"`, `aria-expanded`), en vervangt de knop `.title`
  in de kop. De knop toont het herkomsticoon (R6), de naam (afgekapt) en het pijltje. Het menu:
  1. bovenaan een niet-klikbare regel (`role="presentation"`) met het herkomsticoon en de herkomsttekst
     ("Eigen" of "Gebaseerd op <cursus> van <organisatie>"; `basedOnText` uit `lib/courseReference.js`);
  2. "Naam en beschrijving…" (`role="menuitem"`) → `ed.showSettings = true`;
  3. een scheidingslijn (`role="separator"`);
  4. "Cursus verwijderen…" (`role="menuitem"`, in de foutkleur) → emit `delete`; `CourseEditor.vue` doet
     R4.
  Toetsenbord: bij openen krijgt het eerste menu-item focus; pijl omhoog/omlaag gaan tussen de items,
  Escape sluit en zet de focus terug op de knop (WAI-ARIA menu button). `PublishMenu` krijgt dezelfde
  toetsenbordbediening niet in deze feature (buiten scope).
- **Rationale**: de klik op de naam opende al iets over de cursus; een menu daar is de natuurlijke plek
  voor acties op de hele cursus en voegt geen knop toe (FR-014, SC-006). Het menu laat de herkomst ook
  als zichtbare tekst zien, zodat wie geen tooltip ziet hem toch kan lezen.
- **Alternatives considered**: zie de Clarifications van de spec (publicatiemenu, knop in het venster
  "Naam en beschrijving").

## R6 – Eén bron voor herkomsticonen, ook voor video's

- **Decision**:
  - nieuw `frontend/src/lib/origin.js` met `ORIGIN_ICON` (verhuist uit `lib/courseCard.js`, dat het
    importeert en opnieuw exporteert zodat bestaande imports blijven werken) en twee helpers:
    `courseOrigin(course)` → `{ kind, icon, text }` voor de editor (`own` of `copy`) en
    `videoOrigin(owner)` → `{ kind: 'own' | 'shared', icon: 'building' | 'globe', text: 'Eigen' |
    owner.name }`;
  - nieuw `frontend/src/components/OriginIcon.vue`: het icoon met `role="img"`, `aria-label` en `title`
    = de herkomsttekst, en een `size`-prop. Waar de tekst zichtbaar naast het icoon staat, krijgt het
    icoon `aria-hidden="true"` (prop `decorative`) zodat een schermlezer de tekst niet twee keer leest.
- **Plekken en groottes**:

  | Plek | Icoon | Tekst | Grootte |
  |------|-------|-------|---------|
  | Kaart in de cursusbibliotheek (`CourseCard.vue`) | gebouw / kopie / link / wereldbol | zichtbaar, zoals nu | 18 px (was 13) |
  | Kop van de editor (`CourseMenu.vue`, knop) | gebouw / kopie | tooltip + schermlezer | 18 px |
  | Menu bij de naam, bovenste regel | gebouw / kopie | zichtbaar | 16 px |
  | Venster gedeelde cursus (`CourseLibraryDetailsDialog.vue`) | wereldbol | "Gedeeld door <organisatie>", organisatie klikbaar (filter) | 18 px |
  | Venster overgenomen cursus (`TakenOverCourseDialog.vue`) | link | "Overgenomen van <organisatie>" | 18 px |
  | Videobibliotheek en venster van een video (`OwnerPill.vue`) | gebouw / wereldbol | in de pil, zoals nu ("Eigen" of naam) | 14 px |
  | Videokeuze in de editor (`VideoPicker.vue`, `.owner`) | gebouw / wereldbol | in het label, zoals nu | 13 px |

  In beide vensters staat de herkomst op de eerste regel onder de titel (`p.owner`, waar nu de pil
  staat), vóór het label 360°/Plat: dezelfde plek in beide (FR-023). De rest van de vensters verandert
  niet.
- **Rationale**: één tabel met iconen, één component; de grootte mag per plek verschillen (FR-020). Het
  wereldbol-icoon voor een video van een andere organisatie sluit aan bij "gedeeld" bij cursussen: zo'n
  video is altijd met jou gedeeld (algemeen of selectief).
- **Alternatives considered**: een nieuw icoon voor video's van anderen (dan zijn er twee iconen voor
  hetzelfde idee "van een andere organisatie"); `OwnerPill` vervangen door de kaartstijl (te groot voor
  deze feature; de pil blijft, met icoon).

## R7 – Tests

- **Decision**:
  - **Unit (Vitest)**: `video-library.test.js` en `course-library-filters.test.js` (zoeken op soort,
    combinatie met filter, cursus zonder video's); nieuw `course-delete.test.js` (tekst voor elke
    combinatie van SC-005, verloop bij bevestigen, annuleren en fout); nieuw `origin.test.js`
    (`courseOrigin`, `videoOrigin`, iconen); `editor-round-one.test.js`, `publish-dialog.test.js` en
    `unpublish-dialog.test.js` (melding blijft dezelfde tekst; `editor-based-on` wordt de tooltip/het menu
    in plaats van losse tekst); nieuw `course-menu.test.js` (menu openen, toetsenbord, "Naam en
    beschrijving…", "Cursus verwijderen…" uit tijdens opslaan); `video-picker.test.js`,
    `videos-view.test.js`, `video-details-dialog.test.js`, `taken-over-course-dialog.test.js`,
    `course-card.test.js`, `course-library-view.test.js` (iconen en verwijderen via de gedeelde functie).
  - **e2e (Playwright)**: nieuwe map `e2e/tests/018-editor-library-polish/`:
    - `long-video-name.spec.js`: upload met een naam van 200 tekens (met en zonder spaties); in elke
      weergave en in de videokeuze bij 1024, 1280, 1440 en 1920 px controleren dat
      `document.scrollingElement.scrollWidth <= clientWidth`, dat het paneel en het venster geen
      horizontale scroll hebben, en dat de knop Sluiten in beeld is (SC-001);
    - `header-stable.spec.js`: `boundingBox()` van elk onderdeel van de kop vóór opslaan, tijdens (met een
      vertraagde route) en na opslaan, en na het verdwijnen van de melding; verschil ≤ 1 px en gelijke
      hoogte (SC-002); idem bij publiceren;
    - `search-video-mode.spec.js`: de vijf zoektermen op de vijf plekken (SC-003);
    - `delete-from-editor.spec.js`: verwijderen via het menu, terug op "Mijn cursussen", aantal één lager,
      tekst gelijk aan die in "Mijn cursussen" (SC-004, SC-005);
    - aanpassen: `e2e/tests/011-course-reference-copy/copy-course.spec.js` en `copy-videos.spec.js`
      (`editor-based-on` → de herkomst in het menu bij de naam of het `title` van het icoon).
- **Rationale**: de bugs zijn layoutbugs die alleen in een echte browser te meten zijn; jsdom berekent
  geen layout. De rest is met unit-tests goed af te dekken.
