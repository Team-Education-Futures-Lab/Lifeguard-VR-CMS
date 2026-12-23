# Feature Specification: Platte video's naast 360°-video's (pancake mode)

**Feature Branch**: `Development` (spec-map: `specs/012-flat-video-mode`)

**Created**: 2026-11-30

**Status**: Draft

**Input**: User description: "Platte video's (pancake mode) naast 360°-video's. Wens van de
stakeholder (2026-11-30): gewone, platte video's zijn makkelijker te vinden en te maken, handig voor
demo's. Staat nog niet in requirements.docx (daar alleen FR-13, 360°-video's). Besluiten: het
videotype bepaalt het CMS zelf bij het uploaden (beeldverhouding precies 2:1 = 360°, elke andere
verhouding = plat); de melding "Dit is geen 360°-video" vervalt, alle andere controles blijven; de
docent kiest het type niet en het ligt daarna vast; het uploadvenster laat vóór het uploaden zien
welk type het wordt. Bestaande video's, cursussen en versies zijn 360°. Een cursus is helemaal 360°
of helemaal plat, nooit gemengd; het type volgt de video's die er nu in zitten; haal je de laatste
video weg, dan past weer elk type; de server weigert gemengde cursussen bij opslaan van het concept
en bij publiceren. In de videokeuze van de editor staan video's van het andere type onderaan,
uitgeschakeld, met uitleg. Label "360°"/"Plat" in de videobibliotheek (met filter), het
cursusoverzicht, de editor en de cursusbibliotheek (met filter). Quest-API: GET /courses en
GET /courses/:id krijgen per cursus het type van de live versie ("videoMode": "360" | "flat"); een
versie zonder video's = "360"; een Quest die het veld niet kent, neemt "360" aan; contract bijwerken.
De Quest-app is een aparte spec. Gedeelde video's (spec 003), overgenomen cursussen (spec 010) en
eigen kopieën (spec 011) volgen dezelfde regels; een gepubliceerde versie houdt haar type.
Geaccepteerd risico: een platte video van precies 2:1 wordt als 360° gezien." (volledige tekst: zie
de opdracht bij `/speckit-specify` van 2026-11-30)

**Bronnen**: `docs/Requirements.docx` FR-13 (360°-video's; deze feature is een **afwijking**: de
stakeholder wil ook platte video's, nog niet in de requirements vastgelegd), NFR-03 (eenvoudige
taal); ERD `docs/Diagrams.simp`, tabellen `Video`, `Course` en `CourseVersion`. Bouwt voort op
feature 002 (uploaden en controles, FR-002 t/m FR-003a), 003 (centrale videobibliotheek, zoeken en
filteren), 004/005 (editor, videokeuze, compleetheidscontrole), 006 (publiceren, versies, live
versie), 007 (Quest-API, `specs/007-quest-api/contracts/quest-api.md`), 009 (cursusbibliotheek),
010 (overgenomen cursussen) en 011 (eigen kopie). Quest-repo `docs/backlog.md`, item "Platte
video's (pancake mode)".

## Begrippen

- **Videotype**: elke video is óf een **360°-video** (beeld zoals je het ziet precies twee keer zo
  breed als hoog, zie FR-001)
  óf een **platte video** (elke andere verhouding). Het CMS bepaalt het type bij het uploaden; het
  verandert daarna nooit.
- **Cursustype**: het videotype van de video's in (een versie van) een cursus. Een cursus of versie
  zonder video's heeft nog geen vast type: elk type past.
- **Concepttype**: het type van de video's die nu in het concept van een cursus staan. Dit bepaalt
  welke video's de docent nog kan kiezen.
- **Versietype**: het type van een gepubliceerde versie; ligt vast zodra de versie gepubliceerd is.
  Een versie zonder video's telt voor de Quests als 360°.

## Beslissingen

Deze punten volgen uit de opdracht of zijn door deze spec ingevuld waar de opdracht niets zei
(gemarkeerd met *voorstel*).

1. **Een gepubliceerde cursus mag in een nieuwe versie van type wisselen** (bevestigd in
   Clarifications), zolang het concept geen video's van het oude type meer bevat. De regel "het type
   volgt de video's die er nu in zitten" geldt voor het concept. Haalt de docent alle video's uit
   het concept, dan kan zij video's van het andere type kiezen en publiceren; de nieuwe versie heeft
   dan het nieuwe type, de oude versies houden het hunne. De Quests krijgen het type per live
   versie mee.
2. *Voorstel*: **Wat telt als video in de cursus**: elke video die in een video-onderdeel van het
   concept staat, ook een zacht verwijderde video (constitutie V), een video die de eigenaar heeft
   beperkt, en een meegekregen video in een eigen kopie (spec 011). Een video-onderdeel zonder video
   telt niet mee.
3. *Voorstel*: **Een video vervangen**: bij het kiezen van een video voor een onderdeel telt de video
   die daar nu staat niet mee. Zit er maar één video in de cursus, dan kan de docent die dus direct
   vervangen door een video van het andere type.
4. *Voorstel*: **Kan de browser het bestand niet lezen** (feature 002: dan mag de upload toch door),
   dan staat in het uploadvenster dat het type na het uploaden wordt bepaald; de servercontrole
   bepaalt het type en de bibliotheek toont het daarna.
5. *Voorstel*: **Label bij een cursus zonder video's**: in het cursusoverzicht en de editor staat
   dan geen type-label maar in de editor de uitleg dat de docent 360°- of platte video's kan kiezen.
   In de cursusbibliotheek staat bij een versie zonder video's "360°", net als in de Quest-API.

## Clarifications

### Session 2026-11-30

- Q: Mag een gepubliceerde cursus in een nieuwe versie van type wisselen? → A: Ja, zolang het
  concept geen video's van het andere type meer bevat (dus nooit gemengd). De gepubliceerde versies
  houden hun type; de nieuwe versie krijgt het type van haar video's (Beslissing 1, FR-010).
- Q: Hoe geldt de maximale resolutie voor platte video's, ook als ze staand zijn opgenomen? → A:
  Ongeacht de stand: de lange zijde maximaal 5760 en de korte zijde maximaal 2880 beeldpunten
  (dezelfde instelbare waarden); geen minimum. Voor 360°-video's verandert niets (FR-002a).
- Q: Moet het CMS platte cursussen afschermen voor Quests met een oude app die het type niet kent?
  → A: Nee. Er zijn nog geen Quests in gebruik buiten het projectteam; alle Quests krijgen de
  nieuwe app. Er komen geen maatregelen voor oude apps.
- Q: Moet de melding over een nieuwe versie van een overgenomen cursus noemen dat die versie een
  ander type heeft? → A: Ja, met één zin in eenvoudige taal bij de melding en de keuze "Nieuwe
  versie gebruiken" (FR-016a).
- Q: Hoe ziet de thumbnail van een platte video eruit in de vakken die twee keer zo breed als hoog
  zijn? → A: Het hele beeld staat in het vak, met donkere balken waar het beeld het vak niet vult;
  niets wordt uitgerekt of bijgesneden (FR-011a).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Een platte video uploaden (Priority: P1)

Een docent wil voor een demo een gewone video gebruiken, bijvoorbeeld opgenomen met een telefoon. Zij
kiest het bestand in het uploadvenster. Het venster laat zien dat het een platte video wordt en laat
de upload toe. In de videobibliotheek staat de video met het label "Plat".

**Why this priority**: Zonder platte video's in de bibliotheek kan niets anders van deze feature
gebruikt worden; dit is de kern van de wens van de stakeholder.

**Independent Test**: Upload een geldige MP4/H.264-video van 1920×1080: het uploadvenster toont
vóór het uploaden "platte video", de upload lukt en de bibliotheek toont het label "Plat". Upload
een video van 3840×1920: het venster toont "360°-video" en de bibliotheek "360°".

**Acceptance Scenarios**:

1. **Given** een ingelogde docent, **When** zij een geldige MP4/H.264-video kiest die niet twee keer
   zo breed als hoog is, **Then** toont het uploadvenster vóór het uploaden dat het een platte video
   wordt, met een korte uitleg in eenvoudige taal (in de VR-bril zie je hem op een scherm), en kan
   zij uploaden. De melding "Dit is geen 360°-video …" verschijnt niet meer.
2. **Given** een geldige video die precies twee keer zo breed als hoog is, **When** de docent hem
   kiest, **Then** toont het venster dat het een 360°-video wordt (in de VR-bril kijk je er
   helemaal omheen).
3. **Given** een video met een verkeerd bestandstype, een verkeerde codec of groter dan 10 GB,
   **When** de docent hem kiest, **Then** krijgt zij dezelfde meldingen als nu (feature 002),
   ongeacht het type. Een 360°-video boven 5760×2880 krijgt de bestaande melding over de resolutie.
4. **Given** een platte video die rechtop is opgenomen, bijvoorbeeld 2160×3840, **When** de docent
   hem kiest, **Then** wordt hij geaccepteerd; alleen een platte video waarvan de lange zijde groter
   is dan 5760 of de korte zijde groter dan 2880 wordt geweigerd (FR-002a).
5. **Given** het venster, **When** de docent de video uploadt, **Then** kan zij het type niet kiezen
   of veranderen; het type is het type dat het venster liet zien.
6. **Given** een geüploade video, **When** iemand probeert het type te veranderen, ook buiten de
   interface om, **Then** lukt dat niet.
7. **Given** de videobibliotheek, **When** de docent die opent, **Then** staat bij elke video het
   label "360°" of "Plat", in de lijst en in het videovenster.

---

### User Story 2 - Een cursus met alleen platte video's maken en publiceren (Priority: P1)

Een docent maakt een nieuwe cursus en kiest in het eerste onderdeel een platte video. Vanaf dat moment
is de cursus een platte cursus: in de videokeuze staan de 360°-video's onderaan, uitgeschakeld, met
uitleg. Zij maakt de cursus af en publiceert hem.

**Why this priority**: Een platte video heeft alleen zin als je er een cursus mee kunt maken en
publiceren; samen met User Story 1 is dit het minimale bruikbare geheel.

**Independent Test**: Maak een nieuwe cursus, kies een platte video: de editor toont het label
"Plat"; in de videokeuze van het volgende onderdeel staan de platte video's bovenaan en kiesbaar, de
360°-video's onderaan en uitgeschakeld met uitleg. Publiceer: dat lukt.

**Acceptance Scenarios**:

1. **Given** een cursus zonder video's, **When** de docent de videokeuze opent, **Then** zijn alle
   video's uit haar bibliotheek kiesbaar, elk met hun label, en toont de editor dat zij 360°- of
   platte video's kan kiezen.
2. **Given** een cursus met één of meer platte video's, **When** de docent de videokeuze opent,
   **Then** staan de platte video's bovenaan en kiesbaar, en de 360°-video's onderaan, uitgeschakeld,
   met een uitleg in eenvoudige taal, bijvoorbeeld "360°-video: past niet in deze cursus, want deze
   cursus gebruikt platte video's". Voor een 360°-cursus geldt hetzelfde andersom.
3. **Given** de editor, **When** de cursus video's heeft, **Then** toont de editor het label "360°"
   of "Plat" van de cursus.
4. **Given** een concept dat video's van beide typen zou bevatten, **When** het opgeslagen wordt,
   ook buiten de interface om, **Then** weigert de server het opslaan met een melding in eenvoudige
   taal, en blijft het opgeslagen concept zoals het was.
5. **Given** een cursus met video's van beide typen (bijvoorbeeld door een fout of een gelijktijdige
   wijziging), **When** de docent publiceert, ook buiten de interface om, **Then** weigert de
   compleetheidscontrole (feature 006) het publiceren met een melding in eenvoudige taal.
6. **Given** een complete cursus met alleen platte video's, **When** de docent publiceert, **Then**
   lukt dat en heeft de gepubliceerde versie het type "plat".

---

### User Story 3 - Het type van een cursus verandert mee met de video's (Priority: P2)

Een docent heeft een 360°-cursus gemaakt maar wil er toch een platte cursus van maken. Zij haalt alle
video's uit de onderdelen; daarna kan zij platte video's kiezen. Is de cursus al gepubliceerd, dan
blijft de live versie 360° tot zij het concept publiceert.

**Why this priority**: Zonder deze regel zit een cursus voor altijd vast aan het type van de eerste
video, ook na een vergissing.

**Independent Test**: Maak een cursus met twee 360°-video's. Haal één video weg: de platte video's
blijven uitgeschakeld. Haal de tweede weg: alle video's zijn kiesbaar. Kies een platte video en
publiceer: de nieuwe versie is "plat", de vorige versie blijft "360°".

**Acceptance Scenarios**:

1. **Given** een cursus met nog minstens één video van een type, **When** de docent een andere video
   weghaalt, **Then** blijft het type van de cursus gelijk.
2. **Given** een cursus waarvan de docent de laatste video weghaalt (of het onderdeel verwijdert),
   **When** zij de videokeuze opent, **Then** zijn alle video's weer kiesbaar.
3. **Given** een cursus met precies één video, **When** de docent voor dat onderdeel een andere video
   kiest, **Then** zijn video's van beide typen kiesbaar (de video die wordt vervangen telt niet mee).
4. **Given** een gepubliceerde 360°-cursus waarvan het concept nu platte video's heeft, **When** de
   docent de cursus nog niet opnieuw publiceert, **Then** blijft de live versie 360° en krijgen de
   Quests "360"; na publiceren heeft de nieuwe live versie het type "plat".
5. **Given** de versies van een cursus, **When** een versie gepubliceerd is, **Then** verandert haar
   type nooit meer.

---

### User Story 4 - Labels en filters in bibliotheken en overzicht (Priority: P2)

In de videobibliotheek en de cursusbibliotheek wil de docent snel zien en filteren welke video's en
cursussen 360° of plat zijn. In het cursusoverzicht ziet zij per cursus het type.

**Why this priority**: Met platte en 360°-video's door elkaar is het zonder labels en filters lastig
de juiste video of cursus te vinden; de feature werkt ook zonder, maar minder prettig.

**Independent Test**: Met een bibliotheek met beide typen: filter op "Plat" en controleer dat alleen
platte video's (eigen en gedeeld) overblijven, samen met zoeken en sorteren. Hetzelfde in de
cursusbibliotheek. In het cursusoverzicht heeft elke cursus met video's het juiste label.

**Acceptance Scenarios**:

1. **Given** de videobibliotheek (feature 003), **When** de docent filtert op "360°" of "Plat",
   **Then** staan alleen video's van dat type erin, eigen en gedeelde, en werkt het filter samen met
   zoeken, sorteren en de bestaande filters. Standaard staat het filter op alle typen.
2. **Given** het cursusoverzicht, **When** de docent het opent, **Then** staat bij elke eigen cursus
   en kopie het label van het concepttype, en bij een overgenomen cursus het type van de gekozen
   versie. Een cursus zonder video's heeft geen label.
3. **Given** een gepubliceerde cursus waarvan het concept een ander type heeft dan de live versie,
   **When** de docent het cursusoverzicht opent, **Then** staat er alleen het label van het
   concepttype; het type op de Quests staat niet meer op de kaart (gewijzigd door spec 024).
4. **Given** de cursusbibliotheek (feature 009), **When** de docent die opent, **Then** staat bij
   elke cursus het type van de versie die in de bibliotheek getoond wordt, en kan zij filteren op
   "360°" of "Plat", samen met zoeken, sorteren en de bestaande filters.
5. **Given** de filters, **When** de docent terugkomt in een bibliotheek, **Then** blijft het
   typefilter bewaard zoals de andere filters (feature 003 en 009).

---

### User Story 5 - De Quests krijgen het type van elke cursus (Priority: P1)

De Quest-app moet weten of een cursus 360° of plat is, om hem op de skybox of op een scherm af te
spelen. De Quest-API geeft per cursus het type van de live versie mee. Oudere Quests die het veld niet
kennen, blijven werken.

**Why this priority**: Zonder het type kan de Quest een platte cursus niet goed afspelen; het
contract moet vastliggen voordat de Quest-spec kan beginnen.

**Independent Test**: Publiceer een platte en een 360°-cursus; vraag als Quest de lijst en beide
cursussen op: de platte cursus heeft `"videoMode": "flat"`, de 360°-cursus `"videoMode": "360"`. De
bestaande velden zijn ongewijzigd.

**Acceptance Scenarios**:

1. **Given** een Quest, **When** hij de lijst met cursussen of één cursus opvraagt, **Then** staat bij
   elke cursus het type van de live versie: `"360"` of `"flat"`.
2. **Given** een live versie zonder video's, **When** de Quest hem opvraagt, **Then** is het type
   `"360"`.
3. **Given** een overgenomen cursus (feature 010), **When** de Quest hem opvraagt, **Then** is het
   type dat van de gekozen versie.
4. **Given** een cursus waarvan alleen het concept van type wisselde, **When** de Quest hem opvraagt,
   **Then** krijgt hij het type van de live versie, niet van het concept.
5. **Given** het contract `specs/007-quest-api/contracts/quest-api.md`, **When** deze feature klaar
   is, **Then** beschrijft het het nieuwe veld, met de regel dat een Quest die het veld niet kent of
   mist "360" aanneemt.

---

### User Story 6 - Delen, overnemen en kopiëren volgen dezelfde regels (Priority: P2)

Gedeelde video's, overgenomen cursussen en eigen kopieën hebben hetzelfde type als hun bron en volgen
de regel "nooit gemengd".

**Why this priority**: Zonder dit zouden gedeelde video's of kopieën een weg om de regel heen zijn.

**Independent Test**: Organisatie A deelt een platte video en publiceert en deelt een platte cursus.
B ziet de video met "Plat" en kan hem alleen kiezen in een platte of lege cursus. B neemt de cursus
over: het overzicht toont "Plat" en de Quests van B krijgen `"flat"`. B past hem aan: de kopie is
plat en volgt dezelfde regels.

**Acceptance Scenarios**:

1. **Given** een gedeelde video van een andere organisatie (feature 003), **When** een docent hem
   ziet of kiest, **Then** heeft hij het type dat de eigenaar bij het uploaden kreeg, en geldt de
   regel "nooit gemengd" zoals voor eigen video's.
2. **Given** een overgenomen cursus (feature 010), **When** de eigenaar een nieuwe versie van een
   ander type publiceert, **Then** zegt de melding over de nieuwe versie dat het type verandert
   (FR-016a); stapt de organisatie over, dan krijgen de overgenomen cursus en de Quests het type van
   de nieuwe gekozen versie.
3. **Given** "Aanpassen" van een overgenomen cursus (feature 011), **When** de kopie ontstaat,
   **Then** heeft hij het type van de gekozen versie, en volgen meegekregen video's de regels van
   deze feature.

---

### Edge Cases

- **Platte video van precies 2:1** (geaccepteerd risico): wordt als 360°-video gezien en zo
  afgespeeld. De docent kan het type niet veranderen; het uploadvenster liet het type vóór het
  uploaden zien.
- **Browser kan het bestand niet lezen**: het venster zegt dat het type na het uploaden wordt
  bepaald; de server bepaalt het type met dezelfde regel (Beslissing 4).
- **Bestaande video's**: zijn allemaal 360°-video's, ook die al zacht verwijderd zijn. Bestaande
  cursussen, concepten en versies zijn daardoor 360°.
- **Zacht verwijderde of beperkte video in de cursus**: telt mee voor het type (Beslissing 2).
- **Meegekregen video in een kopie (spec 011)**: telt mee voor het type; omdat hij niet in de
  videokeuze staat, verandert er niets aan wie hem kan kiezen.
- **Twee tabbladen**: in het ene wordt een 360°-video gekozen, in het andere een platte video. Wat
  het eerst wordt opgeslagen, geldt; het tweede opslaan wordt geweigerd als het concept dan gemengd
  zou zijn (FR-008).
- **Alleen vraag-onderdelen of video-onderdelen zonder video**: de cursus heeft geen type; elk type
  past. Kan zo'n versie gepubliceerd worden, dan krijgen de Quests "360".
- **Een oude versie uit de geschiedenis opnieuw publiceren**: de versie houdt haar eigen type.
- **Thumbnail van een platte video**: het hele beeld met donkere balken in het bestaande vak, ook
  bij een staande video; dezelfde afbeelding is de cursusafbeelding voor de Quest (feature 008)
  (FR-011a).
- **Een platte video in portretstand** (hoger dan breed): is een geldige platte video; de grens
  geldt voor de lange en de korte zijde, dus een staande 4K-telefoonvideo (2160×3840) mag (FR-002a).
- **Een rechtop gefilmde telefoonvideo die liggend is opgeslagen** (met een kenmerk "draaien"):
  het type volgt het beeld zoals je het ziet, dus is hij altijd plat, ook als het opgeslagen beeld
  twee keer zo breed als hoog is.
- **Een kleine platte video** (bijvoorbeeld 640×360): mag; er is geen minimumresolutie.
- **De beheerder**: krijgt geen nieuwe functies; het type is voor hem niet aan te passen.

## Requirements *(mandatory)*

### Functional Requirements

**Videotype bij uploaden**

- **FR-001**: Het systeem MUST bij het uploaden het type van elke video bepalen: precies twee keer
  zo breed als hoog = 360°-video, elke andere verhouding = platte video. Het gaat om het beeld
  zoals je het ziet: een video met een kenmerk "draaien" (90° of 270°) of met niet-vierkante
  beeldpunten is altijd een platte video. Feature 002 FR-003 vervalt:
  een video met een andere verhouding MUST NOT meer geweigerd worden.
- **FR-002**: De controles van feature 002 op bestandstype, codec en maximaal 10 GB MUST voor beide
  typen blijven gelden, met dezelfde meldingen. Voor 360°-video's MUST de maximale resolutie
  (standaard 5760×2880, breedte en hoogte) ongewijzigd blijven.
- **FR-002a**: Voor platte video's MUST de maximale resolutie gelden ongeacht de stand: de lange
  zijde maximaal de ingestelde breedte (standaard 5760) en de korte zijde maximaal de ingestelde
  hoogte (standaard 2880), met dezelfde instelling als voor 360°-video's. Er MUST NOT een minimum
  gelden. Een te grote platte video MUST geweigerd worden met een melding in eenvoudige taal die de
  grens noemt (bijvoorbeeld "maximaal 5760 × 2880 beeldpunten, of 2880 × 5760 als de video
  rechtop is").
- **FR-003**: Het uploadvenster MUST vóór het uploaden het type tonen, met een korte uitleg in
  eenvoudige taal wat dat in de VR-bril betekent. Kan de browser het bestand niet lezen, dan MUST het
  venster zeggen dat het type na het uploaden wordt bepaald.
- **FR-004**: De docent MUST NOT het type kunnen kiezen of wijzigen; het type MUST na het uploaden
  vastliggen, ook buiten de interface om. De server MUST het type zelf bepalen en MUST NOT een type
  van de browser overnemen.
- **FR-005**: Alle bestaande video's MUST als 360°-video gelden.

**Nooit gemengd**

- **FR-006**: Het type van een concept MUST het type zijn van de video's die er nu in staan (zie
  Beslissing 2); zonder video's past elk type.
- **FR-007**: In de videokeuze van de editor MUST video's van het andere type onderaan staan,
  uitgeschakeld, met een uitleg in eenvoudige taal waarom ze niet in deze cursus passen. De video die
  in het gekozen onderdeel vervangen wordt, MUST NOT meetellen voor het type.
- **FR-008**: De server MUST het opslaan van een concept met video's van beide typen weigeren, met een
  melding in eenvoudige taal; het opgeslagen concept MUST dan ongewijzigd blijven.
- **FR-009**: De compleetheidscontrole bij publiceren (feature 006, FR-005) MUST een cursus met
  video's van beide typen weigeren, met een melding in eenvoudige taal in de lijst met meldingen.
- **FR-010**: Een gepubliceerde versie MUST haar type houden. Een nieuwe versie MAG een ander type
  hebben dan de vorige, mits het concept dan alleen video's van het nieuwe type bevat (Beslissing 1).

**Labels en filters**

- **FR-011**: De videobibliotheek MUST bij elke video het label "360°" of "Plat" tonen (lijst en
  videovenster) en MUST een filter op type hebben dat samenwerkt met zoeken, sorteren en de bestaande
  filters, en bewaard blijft zoals die (feature 003).
- **FR-011a**: De thumbnail van een platte video MUST het hele beeld tonen, onvervormd en niet
  bijgesneden, met donkere balken waar het beeld het bestaande vak (twee keer zo breed als hoog)
  niet vult. De vakken in de interface en de cursusafbeelding voor de Quest (feature 008) MUST
  NOT van vorm veranderen. Voor 360°-video's verandert de thumbnail niet.
- **FR-012**: Het cursusoverzicht en de editor MUST het label van het concepttype tonen (bij een
  overgenomen cursus: het type van de gekozen versie); zonder video's MUST er geen label staan. Een
  afwijkend type van de live versie hoeft het overzicht niet te tonen (gewijzigd door spec 024, FR-018).
- **FR-013**: De cursusbibliotheek MUST bij elke cursus het type van de getoonde versie tonen (zonder
  video's: "360°") en MUST een filter op type hebben dat samenwerkt met zoeken, sorteren en de
  bestaande filters (feature 009).

**Quest-API**

- **FR-014**: De Quest-API MUST in de lijst met cursussen en bij één cursus per cursus het type van de
  live versie meegeven (`"videoMode": "360"` of `"flat"`); voor een overgenomen cursus het type van
  de gekozen versie. Een versie zonder video's MUST `"360"` zijn.
- **FR-015**: De wijziging MUST een toevoeging zijn: alle bestaande velden en adressen blijven gelijk.
  Het contract `specs/007-quest-api/contracts/quest-api.md` MUST het veld beschrijven, met de regel
  dat een Quest die het veld niet kent of mist "360" aanneemt.

**Delen, overnemen en kopiëren**

- **FR-016**: Gedeelde video's (feature 003), overgenomen cursussen (feature 010) en eigen kopieën
  (feature 011) MUST dezelfde regels volgen: een video houdt het type van het uploaden, een
  overgenomen cursus heeft het type van de gekozen versie, een kopie begint met het type van de
  gekozen versie.
- **FR-016a**: Heeft de nieuwe versie van een overgenomen cursus een ander type dan de gekozen versie,
  dan MUST de melding over de nieuwe versie (feature 010) en de keuze "Nieuwe versie gebruiken" dat in
  één zin in eenvoudige taal zeggen, bijvoorbeeld "Let op: de nieuwe versie gebruikt platte video's
  in plaats van 360°-video's." Bij hetzelfde type MUST die zin er niet staan.

**Algemeen**

- **FR-017**: Alle teksten die de docent ziet MUST in het Nederlands zijn, in eenvoudige taal zonder
  technische termen zoals "2:1", "equirectangulair" of "pancake" (NFR-03).
- **FR-018**: De Quest-app (afspelen op een scherm in plaats van de skybox) valt buiten deze feature;
  het CMS MUST alleen het type opslaan, tonen en via de API doorgeven.

### Key Entities *(include if feature involves data)*

- **Video** (bestaat): krijgt een vast kenmerk voor het videotype (360° of plat), bepaald bij het
  uploaden; bestaande video's krijgen 360°. Het ERD MUST dit nieuwe veld krijgen (constitutie,
  "Bronnen en domeinregels").
- **CourseVersion** (bestaat, feature 006): het type van een versie volgt uit de video's erin; een
  gepubliceerde versie verandert niet, dus haar type ook niet. Het type wordt afgeleid, niet
  opgeslagen (plan, research R4).
- **Course** (bestaat): krijgt geen eigen type; het type volgt uit het concept (editor, overzicht) en
  uit de live of gekozen versie (Quests, bibliotheek).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Een docent zonder technische kennis uploadt een gewone video (bijvoorbeeld van een
  telefoon) en gebruikt hem binnen 5 minuten na het uploaden in een gepubliceerde cursus, zonder hulp.
- **SC-002**: In 100% van de geteste uploads komt het type dat het uploadvenster toont overeen met het
  type in de bibliotheek, en klopt het met de regel (precies twee keer zo breed als hoog = 360°).
- **SC-003**: 0% van de pogingen om een cursus met beide typen op te slaan of te publiceren slaagt, ook
  niet buiten de interface om.
- **SC-004**: 100% van de bestaande video's, cursussen en versies is na de invoering 360°, en Quests
  die het nieuwe veld niet kennen blijven 100% van de bestaande cursussen downloaden en afspelen.
- **SC-005**: Met het typefilter vindt een docent in een bibliotheek met 200 video's of cursussen
  binnen 30 seconden alle platte video's of cursussen.
- **SC-006**: Voor 100% van de cursussen die een Quest ziet, geeft de API het type van de live of
  gekozen versie, ook als het concept een ander type heeft.

## Assumptions

- De stakeholder laat de wens als nieuwe requirement vastleggen in `docs/Requirements.docx`; tot dan
  is deze spec de bron, en wijkt zij bewust af van FR-13 ("360°-video's").
- Constitutie principe III spreekt van "360°-video's"; de regels (bestanden op schijf, nginx serveert)
  gelden ongewijzigd ook voor platte video's. Het plan toetst of de tekst van de constitutie een
  verduidelijking (PATCH) nodig heeft.
- De Quest-app leest het nieuwe veld pas na een aparte spec in de Quest-repo. Tot die tijd speelt een
  Quest een platte cursus af alsof hij 360° is. Dat is acceptabel: er zijn nog geen Quests in gebruik
  buiten het projectteam en alle Quests krijgen de nieuwe app, dus het CMS neemt geen maatregelen
  voor oude apps (bevestigd in Clarifications).
- Er komt geen veld per video in de Quest-API; het type per cursus is genoeg, omdat een versie nooit
  gemengd is.
- De docent hoeft een 2:1-video die eigenlijk plat is niet als plat te kunnen markeren (geaccepteerd
  risico); wie dat wil, kan de video in een andere verhouding opslaan.
- Er is één account per organisatie (feature 001).
- Buiten scope: de Quest-app, het type achteraf wijzigen, gemengde cursussen, 3D-360°-video's, en
  video's omzetten van het ene naar het andere type.
