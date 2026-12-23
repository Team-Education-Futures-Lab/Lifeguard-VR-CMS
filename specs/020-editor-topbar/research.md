# Research: Duidelijke topbar in de cursuseditor

**Feature**: [spec.md](spec.md) | **Plan**: [plan.md](plan.md)

## Hoe het nu werkt

- **Topbar**: `frontend/src/editor/CourseEditor.vue` (`header.bar`, met `flex-wrap: wrap`), met
  `CourseMenu`, `VideoModePill`, `PublicationStatus`, `PublishMenu`, de weergaveknoppen, undo/redo, de
  prullenbak, `CompletenessStatus`, "Canvas ordenen" en opslaan.
- **Opslaan**: `saveDraft()` in `editor/context.js` stuurt het hele concept (`PUT /courses/:id`). `dirty`
  vergelijkt een momentopname (`snapCourse`) met de laatst opgeslagen versie; canvasposities tellen mee.
- **Publiceren**: `publish()` in `context.js` doet niets zolang `dirty` waar is; het menu zegt dan "Sla eerst
  je wijzigingen op". De server publiceert het opgeslagen concept (`POST /courses/:id/publish`), samen met de
  beschikbaarheid. Is de inhoud gelijk aan de live versie, dan komt er geen nieuwe versie; posities tellen
  daar niet mee.
- **Beschikbaarheid**: `Course.visibility` (`private`, `selective`, `public`; standaard `private`) en
  `CourseAccess`. `PUT /courses/:id/availability` weigert een cursus die niet live is met
  `409 course_not_live`. De cursusbibliotheek toont alleen live cursussen.
- **Huisstijl**: `stores/style.js` past `--brand` en `--brand-2` aan. `.btn-primary` volgt `--brand`; `--ok`
  (#2e7a4e) niet.

## R1. Publiceerknop en alles links daarvan

- **Decision**: `PublishMenu.vue`, `PublishDialog.vue`, `PublicationStatus.vue`, `CourseMenu.vue`,
  `VideoModePill.vue` en `publish()` in `context.js` veranderen niet. Het menu-item "Beschikbaarheid wijzigen"
  blijft en opent hetzelfde venster als de nieuwe knop.
- **Rationale**: dit deel is buiten scope geplaatst; een latere feature komt erop terug.
- **Gevolg**: publiceren vraagt nog steeds eerst om opslaan ("Sla eerst je wijzigingen op"), en de actie voor
  beschikbaarheid staat tijdelijk op twee plekken.

R2 is vervallen: de tekst van de publiceerknop verandert niet.

## R3. Beschikbaarheid vóór het publiceren

- **Decision**: `changeAvailability` weigert niet meer als er geen live versie is, maar slaat de keuze op. De
  waarschuwing over beperkte video's komt dan niet bij het kiezen, maar bij het publiceren. Geen migratie.
  `courseNotLive` vervalt als niets anders hem gebruikt.
- **Rationale**: `checkSharingWarning` slaat niet-live cursussen al over, en publiceren vergelijkt met
  `before.live = false`, zodat de waarschuwing daar altijd komt. De bibliotheek filtert al op live.
- **Alternatives considered**: de keuze alleen in de browser bewaren (weg na herladen); een apart veld voor de
  "geplande" beschikbaarheid (extra data zonder voordeel).
- **Gevolgen in de frontend**: teksten die "gedeeld" afleiden uit alleen `visibility` kloppen dan niet meer:
  - de zin over andere organisaties bij verwijderen mag alleen bij een gepubliceerde cursus;
  - de vraag "N organisaties kunnen deze cursus niet meer zien" mag alleen bij een live cursus.

## R4. Iconen en statusbadge

- **Decision**: de drie bestanden komen in `frontend/src/assets/availability/` als `private.svg`,
  `selective.svg` en `public.svg` (Engelse namen, constitution VI; de gebruiker noemde ze `prive.svg`,
  `selectief.svg` en `publiek.svg`). `lib/availability.js` legt per
  status naam, icoon en kleur vast. `components/AvailabilityBadge.vue` toont ze, met of zonder tekst. Het
  icoon wordt getekend als CSS-`mask` met `background: currentColor`.
- **Rationale**: met een mask is het icoon altijd wit, welke kleur er ook in de SVG staat. De CSP staat
  `img-src 'self' data:` al toe. Kleur en naam staan op één plek voor de latere kaarten.
- **Voorwaarde**: de SVG's hebben een doorzichtige achtergrond en een `viewBox`; anders wordt het een vlak.
- **Alternatives considered**: `<img>` (kleur ligt vast in het bestand); de paden in `Icon.vue` (de gebruiker
  levert bestanden aan); een SVG-plugin (nieuwe dependency).
- **Contrast met wit**: alle drie de kleuren halen ruim 4,5:1.

## R5. Namen Privé, Selectief en Publiek

- **Decision**: `AvailabilityPicker` gebruikt deze namen alleen bij `subject="course"`. Ook de melding "Kies
  minstens één organisatie, of kies …" krijgt daar de naam Privé. Video's en "Mijn cursussen" houden hun
  namen.
- **Rationale**: het publiceervenster en het beschikbaarheidsvenster gebruiken deze picker, dus één aanpassing
  dekt beide. De bibliotheken zijn buiten scope.
- **Gevolg**: tot de vervolgstap heet dezelfde status in "Mijn cursussen" nog "Alleen eigen organisatie".

## R6. Plek van de knoppen

- **Decision**: de beschikbaarheidsknop en de prullenbak komen direct na `.publication-bar`. De groep `.right`
  krijgt `margin-left: auto`, die nu op de weergaveknoppen staat, en bevat undo, redo, "nog te doen" en
  opslaan. `flex-wrap` en alles links van de nieuwe knoppen blijven gelijk. Knoppen met wisselende tekst houden
  `.stack-labels`.
- **Rationale**: de rechtergroep staat dan altijd tegen de rechterkant. Er verdwijnt meer uit de topbar
  (weergaveknoppen, "Canvas ordenen", de tekst van "nog te doen" en "Opslaan als concept") dan erbij komt, dus
  hij past eerder op één regel dan nu.
- **Beperking**: met een lange titel en een lange publicatiestatus kan de topbar op smallere schermen nog over
  twee regels lopen, zoals nu ook kan. Dat is pas op te lossen als het linkerdeel in scope komt.
- **Alternatives considered**: beide knoppen in de vaste groep rechts (los van de andere acties voor de hele
  cursus); de titel een vaste breedte geven (buiten scope).

## R7. Groene opslaanknop

- **Decision**: een nieuwe klasse `.btn-save` met vaste kleur `--ok`. In uitgeschakelde toestand blijft hij
  groen, met een lichtere tint en leesbare tekst, in plaats van de algemene `opacity: 0.5`.
- **Rationale**: `--ok` hangt niet af van de huisstijl en wit erop is goed leesbaar.
- **Gevolg**: de korte groene flits na opslaan vervalt; de melding onder de knop blijft.

## R8. Eén weergave

- **Decision**: de weergaven "Canvas" (met venster) en "Lijst" worden verwijderd, met de code die alleen
  daarvoor bestaat: `OverviewList.vue`, `RouteTree.vue`, `NodeModal.vue`, `lib/editorPreference.js`, en
  `variant`, `lastCanvas` en `modalId` in `context.js`. Een oude voorkeur in de browser wordt genegeerd.
- **Rationale**: de code is anders onbereikbaar en moet wel onderhouden worden. Git bewaart hem.
- **Alternatives considered**: de code laten staan (dode code en tests zonder doel).

## R9. Canvas ordenen

- **Decision**: een `icon-btn` in de bestaande groep `.tools.right` van `CanvasEditor.vue`, die dezelfde
  `ed.tidyCanvas()` aanroept en `data-test="tidy"` houdt.
- **Rationale**: "terug naar begin" bestaat niet als knop; "Alles in beeld" staat al in die groep.

## R10. Testen

- **Decision**: gedrag en teksten in Vitest, de backendwijziging in de bestaande integratietest, en plek en
  hoogte in Playwright (jsdom berekent geen layout). `openCourse` in `e2e/helpers/course.js` kiest geen
  weergave meer; tests die op "Canvas" of "Lijst" leunen, gaan via het paneel.
- **Rationale**: dit volgt de bestaande opzet. De helper vangt een groot deel van de e2e-wijzigingen op.
