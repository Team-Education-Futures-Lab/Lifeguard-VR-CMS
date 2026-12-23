# Feature Specification: Duidelijke topbar in de cursuseditor

**Feature Branch**: `Development` (spec-map: `specs/020-editor-topbar`)

**Created**: 2026-12-23

**Status**: Draft

**Input**: User description: "Verbeter de topbar van de bestaande cursuseditor. Dit is een aanpassing van
een werkend systeem, geen nieuwe editor. Gebruikers zijn docenten met enige technische ervaring, geen
experts. Uit usabilitytests bleek dat testers niet wisten wat de prullenbak verwijdert, niet konden vinden
waar je de beschikbaarheid aanpast en twijfelden tussen 'Opslaan als concept' en publiceren. Een lange
cursustitel liet de knoppen verschuiven." De volledige wensen (indeling, opslaan en publiceren,
beschikbaarheid, verwijderen, nog te doen, canvas, acceptatiecriteria en scope) zijn verwerkt in de
requirements hieronder, behalve wat later buiten scope is geplaatst (zie Clarifications).

**Bronnen**: usabilitytests van de cursuseditor; `docs/Requirements.docx` NFR-03 (eenvoudige taal);
`docs/backlog.md`, "UI-refactor van de cursus-editor". Past gedrag aan uit feature 004 (opslaan), 005
(controlestatus, canvas ordenen), 006 (publiceren en onpubliceren), 009 (beschikbaarheid), 011 (eigen
kopie) en 018 (indeling van de kop, verwijderen vanuit de editor).

## Begrippen

- **Topbar**: de bovenbalk van de cursuseditor (in feature 018 "de kop").
- **Ongewijzigd deel**: de publiceerknop met zijn menu en alles links daarvan: terug, titel met herkomst en
  menu, het label 360°/Plat en de publicatiestatus.
- **Beschikbaarheid**: welke organisaties de cursus in de cursusbibliotheek zien.
  - **Privé**: alleen de eigen organisatie (nu "Alleen eigen organisatie").
  - **Selectief**: de eigen organisatie en de gekozen organisaties (nu "Selectief beschikbaar").
  - **Publiek**: alle organisaties (nu "Algemeen beschikbaar").
- **Publiceren**: de cursus op de VR-brillen van de eigen organisatie zetten. Dit staat los van de
  beschikbaarheid.
- **Eigen kopie**: een aangepaste kopie van een overgenomen cursus (feature 011); die is nooit te delen.
- **Nog te doen**: de punten die de controle van de cursus nog vindt (feature 005).

## Clarifications

### Session 2026-12-23

- Q: Wanneer kan een docent de beschikbaarheid wijzigen? → A: Altijd, ook vóór het publiceren. De keuze
  blijft daarnaast in het publiceervenster staan (FR-016, FR-016a).
- Q: Welke knop is "de knop voor canvasinstellingen"? → A: De weergaveknoppen "Canvas / Canvas + paneel /
  Lijst". De editor houdt één vaste weergave: "Canvas + paneel" (FR-028).
- Q: Horen de publiceerknop en alles links daarvan bij deze feature? → A: Nee, voor nu buiten scope; daar
  verandert niets aan. Dit vervangt de eerdere wensen en antwoorden over de knoptekst, over publiceren dat
  eerst opslaat en over de breedte van de titel (FR-006, Buiten scope).
- Q: Verdwijnt "Beschikbaarheid wijzigen" uit het menu van de publiceerknop? → A: Nee, het menu blijft gelijk;
  de actie staat tijdelijk op twee plekken (FR-013).
- Q: Waar komen de beschikbaarheidsknop en de prullenbak, nu de titel van breedte blijft wisselen? → A:
  Links, direct na de publiceerknop. Ze mogen meeschuiven met de titel en de publicatiestatus tot dat deel
  wordt aangepakt; de knoppen rechts staan vast (FR-001, FR-005).
- Q: Krijgt "Mijn cursussen" nu al de namen Privé, Selectief en Publiek? → A: Nee, later, samen met de
  iconen op de kaarten (FR-018, Buiten scope).
- Q: Wat doet de topbar op een scherm smaller dan 1024 pixels? → A: Niet ondersteund; er wordt niets voor
  geregeld of getest (FR-005, Buiten scope).
- Q (na het bekijken van de gebouwde versie): Wat opent de beschikbaarheidsknop? → A: Een dropdown met de drie
  statussen. Alleen Selectief opent daarna een venster, om de organisaties te kiezen (FR-016).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Opslaan zonder twijfel (Priority: P1)

Een docent past een cursus aan. Rechtsboven staat één groene knop "Opslaan". De naam zegt niets meer over een
concept, en de knop ziet er bij elke organisatie hetzelfde uit.

**Why this priority**: testers twijfelden tussen "Opslaan als concept" en publiceren. Opslaan is de actie die
een docent het vaakst doet.

**Independent Test**: open de editor bij een organisatie met een opvallende huisstijl, wijzig een cursus en
sla op.

**Acceptance Scenarios**:

1. **Given** een cursus met niet-opgeslagen wijzigingen, **When** de docent de topbar bekijkt, **Then** staat
   rechtsboven een groene knop "Opslaan" en komt "Opslaan als concept" nergens in de editor voor.
2. **Given** een organisatie met een huisstijl in een andere kleur, **When** de docent de editor opent,
   **Then** is de opslaanknop hetzelfde groen als zonder huisstijl.
3. **Given** de docent heeft net opgeslagen, **When** er niets meer op te slaan is, **Then** zegt de knop
   "Opgeslagen" en is hij nog steeds groen.
4. **Given** de publiceerknop, **When** de docent die gebruikt, **Then** werken de knop, het menu, publiceren
   en onpubliceren zoals vóór deze feature.

---

### User Story 2 - De beschikbaarheid zien en aanpassen (Priority: P1)

De docent ziet in de topbar altijd of de cursus Privé, Selectief of Publiek is. Een klik op die knop opent
een dropdown met de drie statussen. Bij Selectief kiest de docent daarna de organisaties; daar staat duidelijk
dat de eigen organisatie toegang houdt.

**Why this priority**: testers konden niet vinden waar je de beschikbaarheid aanpast. Een verkeerd idee over
wie een cursus ziet, kan ertoe leiden dat inhoud ongewild gedeeld wordt.

**Independent Test**: vraag een docent zonder uitleg om een cursus met één andere organisatie te delen, en
controleer dat de knop daarna de nieuwe status toont.

**Acceptance Scenarios**:

1. **Given** een nieuwe cursus, **When** de docent de editor opent, **Then** toont de beschikbaarheidsknop
   "Privé" met een slot met deelteken en een pijltje, wit op #3f434a.
2. **Given** een cursus die met gekozen organisaties gedeeld is, **When** de docent de topbar bekijkt,
   **Then** toont de knop "Selectief" met een gebouw met deelteken, wit op #1e4570.
3. **Given** een cursus voor alle organisaties, **When** de docent de topbar bekijkt, **Then** toont de knop
   "Publiek" met een wereldbol met deelteken, wit op #24533a.
4. **Given** de dropdown van de knop, **When** de docent Selectief kiest, **Then** opent een venster om
   organisaties te kiezen, waarin staat dat de eigen organisatie altijd toegang houdt, ook als die niet in de lijst staat.
5. **Given** de dropdown van de knop, **When** de docent Privé of Publiek kiest, **Then** opent er geen venster
   (behalve als er een bestaande vraag of waarschuwing nodig is) en toont de
   knop meteen de nieuwe status, zonder dat de pagina herladen wordt.
6. **Given** een gepubliceerde cursus, **When** de docent "Beschikbaarheid wijzigen" kiest in het menu van de
   publiceerknop, **Then** opent het bestaande venster met de drie keuzes.
7. **Given** een nooit gepubliceerde cursus, **When** de docent in de dropdown Publiek kiest,
   **Then** toont de knop "Publiek", zien andere organisaties de cursus nog niet, en staat
   Publiek vooraf ingevuld in het publiceervenster.
8. **Given** een eigen kopie, **When** de docent de topbar bekijkt, **Then** toont de knop "Privé" en legt
   hij uit dat een aangepaste kopie niet gedeeld kan worden.

---

### User Story 3 - Weten wat de prullenbak verwijdert (Priority: P1)

De prullenbak staat links, bij de andere acties voor de hele cursus. De tooltip en de bevestiging zeggen
allebei dat de hele cursus wordt verwijderd.

**Why this priority**: testers wisten niet of de prullenbak de cursus of het geselecteerde blok verwijdert.
Een vergissing heeft hier grote gevolgen.

**Independent Test**: selecteer een blok, klik op de prullenbak en controleer dat tooltip en bevestiging over
de hele cursus gaan en dat er zonder bevestiging niets verdwijnt.

**Acceptance Scenarios**:

1. **Given** de editor met een geselecteerd blok, **When** de docent de muis op de prullenbak houdt of er met
   het toetsenbord heen gaat, **Then** staat er "Hele cursus verwijderen".
2. **Given** een geselecteerd blok, **When** de docent op de prullenbak klikt, **Then** noemt de bevestiging
   de naam van de cursus en zegt die dat de hele cursus met alle blokken wordt verwijderd.
3. **Given** de bevestiging, **When** de docent annuleert, **Then** blijven de cursus, het geselecteerde blok
   en de niet-opgeslagen wijzigingen zoals ze waren.
4. **Given** de bevestiging, **When** de docent bevestigt, **Then** wordt de cursus verwijderd en gaat de
   docent naar "Mijn cursussen", zoals nu.

---

### User Story 4 - Een rustige topbar met vaste knoppen rechts (Priority: P2)

Beschikbaarheid en verwijderen staan links, na de publiceerknop. Opslaan, "nog te doen", undo en redo staan
rechts en blijven daar staan, ook als de docent opslaat of een punt oplost.

**Why this priority**: verschuivende knoppen leiden tot misklikken, maar de editor blijft wel bruikbaar.

**Independent Test**: vergelijk de plek van de knoppen rechts vóór, tijdens en na opslaan, en bij een korte en
een lange titel op een breed scherm.

**Acceptance Scenarios**:

1. **Given** een schermbreedte van 1024, 1280, 1440 of 1920 pixels, **When** de docent opslaat, een open punt
   maakt of oplost, of de beschikbaarheid wijzigt, **Then** wordt de topbar niet hoger en verschuift er geen
   knop.
2. **Given** een scherm van 1920 pixels, **When** de docent een cursus met een titel van 5 tekens en een met
   255 tekens opent, **Then** staan opslaan, "nog te doen", undo en redo op dezelfde plek.
3. **Given** dezelfde cursus en schermbreedte, **When** de topbar vóór en na deze feature vergeleken wordt,
   **Then** is hij niet hoger geworden.

---

### User Story 5 - In één oogopslag zien wat nog moet (Priority: P2)

Bij de opslaanknop staat een vinkje als alles in orde is, of een rode cirkel met het aantal open punten. Een
klik op de cirkel opent de lijst zoals de docent die kent.

**Why this priority**: het maakt de topbar rustiger; de lijst zelf werkt al.

**Independent Test**: open een cursus met drie open punten, los ze een voor een op en volg de indicator.

**Acceptance Scenarios**:

1. **Given** een cursus met 3 open punten, **When** de docent de topbar bekijkt, **Then** staat er een rode
   cirkel met "3".
2. **Given** die cursus, **When** de docent op de cirkel klikt, **Then** opent de lijst met taken, zonder de
   kop "Nog te doen voordat de cursus af is …", en brengt een klik op een punt hem naar het juiste blok.
3. **Given** een cursus zonder open punten, **When** de docent de topbar bekijkt, **Then** staat er alleen een
   vinkje, met een tooltip en toegankelijke naam die zeggen dat de cursus compleet is.

---

### User Story 6 - Canvasacties bij het canvas (Priority: P3)

"Canvas ordenen" staat als kleine knop rechtsonder op het canvas, bij de zoomknoppen, en niet meer in de
topbar. De weergaveknoppen verdwijnen; de editor toont altijd "Canvas + paneel".

**Why this priority**: dit maakt ruimte in de topbar. De docent kan nog steeds alles bewerken, via het canvas
en het paneel.

**Independent Test**: versleep blokken, klik rechtsonder op "Canvas ordenen" en maak het ongedaan.

**Acceptance Scenarios**:

1. **Given** het canvas, **When** de docent rechtsonder kijkt, **Then** staat daar een kleine knop met alleen
   een icoon en de tooltip "Canvas ordenen", in dezelfde groep als de zoomknoppen.
2. **Given** versleepte blokken, **When** de docent op die knop klikt, **Then** worden de blokken geordend
   zoals nu, met dezelfde melding en de mogelijkheid om het ongedaan te maken.
3. **Given** de topbar, **When** de docent die bekijkt, **Then** staan "Canvas ordenen" en de weergaveknoppen
   "Canvas / Canvas + paneel / Lijst" er niet meer in.
4. **Given** elke cursus, **When** de docent de editor opent, **Then** ziet hij het canvas, met het paneel
   ernaast zodra hij een blok selecteert.

### Edge Cases

- **Niets op te slaan**: de opslaanknop blijft groen, is niet te gebruiken en zegt "Opgeslagen".
- **Beperken van de beschikbaarheid en beperkte video's**: de bestaande vragen en waarschuwingen blijven.
- **Geen andere organisaties**: Selectief is niet te kiezen, met de bestaande uitleg.
- **Meer dan 99 open punten**: de cirkel toont "99+"; de toegankelijke naam noemt het echte aantal.
- **Undo of redo in een tekstveld**: de sneltoetsen werken daar op de tekst in het veld, zoals nu.
- **Selectief of Publiek, maar niet gepubliceerd**: de knop toont de gekozen status; het venster zegt dat
  andere organisaties de cursus pas na het publiceren zien.

## Requirements *(mandatory)*

### Functional Requirements

FR-004 en FR-009 tot en met FR-012 zijn vervallen, omdat ze over het ongewijzigde deel gingen.

**Indeling**

- **FR-001**: De beschikbaarheidsknop en "Hele cursus verwijderen" MUST links staan, direct na de publiceerknop,
  zodat alle acties voor de hele cursus bij elkaar staan.
- **FR-002**: Rechts in de topbar MUST de opslaanknop staan, met de "nog te doen"-indicator ernaast.
- **FR-003**: Undo en redo MUST in de topbar blijven, en de bestaande sneltoetsen MUST blijven werken.
- **FR-005**: Vanaf 1024 pixels breed MUST de topbar bij dezelfde cursus niet hoger zijn dan vóór deze feature.
  Opslaan, een andere "nog te doen"-stand of een andere beschikbaarheid MUST NOT een knop laten verschuiven.
  De knoppen rechts MUST tegen de rechterkant staan, los van de lengte van de titel. De beschikbaarheidsknop
  en de prullenbak MAY meeschuiven met de titel en de publicatiestatus. Smallere schermen worden niet
  ondersteund.
- **FR-006**: De publiceerknop en alles links daarvan (terug, titel met herkomst en menu, 360°/Plat,
  publicatiestatus) MUST in uiterlijk, tekst en werking gelijk blijven.

**Opslaan**

- **FR-007**: De opslaanknop MUST "Opslaan" heten; "Opslaan als concept" MUST uit alle teksten van de editor
  verdwijnen.
- **FR-008**: De opslaanknop MUST in elke toestand groen zijn, los van de huisstijl. Of er iets op te slaan
  is, MUST ook aan de tekst te zien zijn.

**Beschikbaarheid**

- **FR-013**: De topbar MUST een eigen beschikbaarheidsknop hebben die altijd de opgeslagen status toont met
  icoon, tekst en kleur, en een pijltje (behalve bij een eigen kopie, FR-019). "Beschikbaarheid wijzigen"
  blijft daarnaast in het publiceermenu staan en opent het venster met de drie keuzes.
- **FR-014**: De statussen MUST er zo uitzien, met witte tekst en iconen:

  | Status | Icoon | Achtergrond |
  |--------|-------|-------------|
  | Privé | slot met deelteken | #3f434a |
  | Selectief | gebouw met deelteken | #1e4570 |
  | Publiek | wereldbol met deelteken | #24533a |

- **FR-015**: Een nieuwe cursus MUST standaard op Privé staan.
- **FR-016**: De knop MUST een dropdown met Privé, Selectief en Publiek openen, ook als de cursus nog niet
  gepubliceerd is. Privé en Publiek MUST meteen gelden; de bestaande vraag over organisaties die toegang
  verliezen en de waarschuwing over beperkte video's blijven. Alleen Selectief MUST een venster openen, om de
  organisaties te kiezen.
  Een keuze vóór het publiceren MUST bewaard worden, maar andere organisaties MUST de cursus pas na het
  publiceren zien; het venster MUST dat dan zeggen. De dropdown toont alleen de drie statussen, met hetzelfde
  icoon, dezelfde tekst en dezelfde kleur als de knop, zonder uitleg.
- **FR-016a**: Het publiceervenster MUST de keuze voor beschikbaarheid houden, vooraf ingevuld met de
  opgeslagen beschikbaarheid. Een andere keuze daar MUST na het publiceren ook op de knop te zien zijn.
- **FR-017**: Het beschikbaarheidsvenster MUST bij Selectief duidelijk zeggen dat de eigen organisatie altijd
  toegang houdt.
- **FR-018**: Het beschikbaarheidsvenster van een cursus MUST dezelfde namen gebruiken als de knop: Privé,
  Selectief en Publiek. Het publiceervenster MUST dat ook doen. "Mijn cursussen" houdt de huidige namen.
- **FR-019** *(gewijzigd door spec 027: de uitleg verschijnt binnen 0,2 seconde, en meteen bij focus met het toetsenbord)*: Bij een eigen kopie MUST de knop Privé tonen, geen pijltje hebben, niet te wijzigen zijn en
  uitleggen waarom.
- **FR-020**: Icoon, naam en kleur van een status MUST op één plek vastliggen en herbruikbaar zijn, met en
  zonder tekst, zodat de bibliotheken ze later kunnen gebruiken.

**Cursus verwijderen**

- **FR-021**: De prullenbak MUST een duidelijkere kleur hebben dan nu, herkenbaar als gevaarlijke actie, maar
  minder opvallend dan opslaan.
- **FR-022**: De tooltip en toegankelijke naam MUST "Hele cursus verwijderen" zijn.
- **FR-023**: De bevestiging MUST de naam van de cursus noemen en zeggen dat de hele cursus met alle blokken
  wordt verwijderd. De bestaande zinnen over VR-brillen en ontvangers MUST blijven. De zin over
  andere organisaties in de cursusbibliotheek MUST alleen verschijnen als de cursus gepubliceerd en gedeeld is.
- **FR-024**: Er MUST NOT iets verwijderd worden zonder bevestiging.

**Nog te doen**

- **FR-025**: Zonder open punten MUST de indicator alleen een vinkje tonen; met open punten een rode cirkel
  met het aantal.
- **FR-026**: De lijst met taken MUST blijven werken zoals nu, zonder de kop "Nog te doen voordat de cursus af
  is. Opslaan als concept kan altijd."

**Canvas**

- **FR-027**: "Canvas ordenen" MUST uit de topbar verdwijnen en als kleine icoonknop rechtsonder op het canvas
  staan, bij de zoomknoppen en "Alles in beeld", met dezelfde werking.
- **FR-028**: De weergaveknoppen "Canvas / Canvas + paneel / Lijst" MUST uit de topbar verdwijnen. De editor
  MUST altijd de weergave "Canvas + paneel" gebruiken; de weergaven "Canvas" en "Lijst" vervallen.

**Toegankelijkheid**

- **FR-029**: Elke knop met alleen een icoon MUST een tooltip en een toegankelijke naam hebben.
- **FR-030**: Een status MUST NOT alleen aan kleur te herkennen zijn.
- **FR-031**: Alle knoppen en menu's in de topbar MUST met het toetsenbord te bedienen zijn.

### Key Entities

- **Cursus**: heeft een titel, een beschrijving, een publicatiestatus en een beschikbaarheid.
- **Beschikbaarheid**: Privé, Selectief (met gekozen organisaties) of Publiek. De betekenis en de bestaande
  gegevens veranderen niet, alleen de namen op het scherm.
- **Publicatiestatus**: niet gepubliceerd, gepubliceerd, of gepubliceerd met nieuwe wijzigingen.
- **Open punt**: een melding van de controle, die bij een blok of bij de hele cursus hoort.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In een nieuwe usabilitytest met minstens 5 docenten vindt minstens 80% zonder hulp binnen 30
  seconden waar je de beschikbaarheid aanpast.
- **SC-002**: In die test zegt minstens 80% vóór het klikken juist dat de prullenbak de hele cursus
  verwijdert.
- **SC-003**: In die test legt minstens 80% het verschil tussen "Opslaan" en "Publiceren" juist uit.
- **SC-004**: Bij opslaan, een andere "nog te doen"-stand en een andere beschikbaarheid verschuift geen knop
  meer dan 1 pixel, bij 1024, 1280, 1440 en 1920 pixels.
- **SC-005**: Bij dezelfde cursus en schermbreedte is de topbar niet hoger dan vóór deze feature.
- **SC-006**: Alle knoppen met alleen een icoon hebben een tooltip en een toegankelijke naam, en elke status
  is zonder kleur te herkennen.
- **SC-007**: Alle functies die niet in deze specificatie veranderen, werken na de wijziging nog.

## Assumptions

- Publiceren werkt alleen op een opgeslagen cursus, zoals nu ("Sla eerst je wijzigingen op").
- Het publiceervenster gebruikt dezelfde keuzelijst voor de beschikbaarheid als het beschikbaarheidsvenster.
  De nieuwe namen en uitleg verschijnen daar dus ook; verder verandert dat venster niet.
- "Terug naar begin" is de bestaande knop "Alles in beeld"; er komt geen nieuwe knop bij.
- De melding na opslaan zegt "Opgeslagen" in plaats van "Concept opgeslagen".
- De bevestiging bij verwijderen is gedeeld met "Mijn cursussen" (feature 018); de duidelijkere tekst
  verschijnt daar dus ook.
- De gebruiker heeft de drie iconen voor de beschikbaarheid aangeleverd in `frontend/src/assets/iconen/svg/`.
  Publiek is groen (#24533a); het paars in het voorbeeld `knop.css` geldt niet.
- Bestaande tests en handleidingen die oude teksten of plekken noemen, worden bijgewerkt.

**Buiten scope**: de publiceerknop en alles links daarvan (daar komt een latere feature op terug); de cursus- en videobibliotheek, ook de iconen op de kaarten en de namen van de
beschikbaarheid in "Mijn cursussen" en bij video's (tot die vervolgstap heeft dezelfde status daar een
andere naam dan in de editor); de topbar op schermen smaller dan 1024 pixels; de rest van de UI-refactor uit de backlog; de Quest-app.
