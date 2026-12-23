# Feature Specification: Sidebar en blokken van de cursuseditor

**Feature Branch**: `Development` (spec-map: `specs/022-editor-sidebar-blocks`)

**Created**: 2026-12-23

**Status**: Draft

**Input**: User description: "Verbeter de sidebar en de blokken van de bestaande cursuseditor. Dit is een
aanpassing van een werkend systeem. Gebruikers zijn docenten met enige technische ervaring, geen experts. In
usabilitytests was niet duidelijk welk antwoord goed was ingesteld, dachten testers dat '+ Video' een video
uploadt, wilden ze vanuit de editor uploaden en was het startonderdeel moeilijk te vinden." De volledige wensen
(namen, sidebar, vraagblok, 'Gaat naar'-menu, video uploaden, canvas, acceptatiecriteria en scope) zijn verwerkt
in de requirements hieronder.

**Bronnen**: `docs/Requirements.docx` NFR-03 (eenvoudige taal); `docs/backlog.md`, "UI-refactor van de
cursus-editor". Past gedrag aan uit feature 004 (FR-014: video kiezen; FR-017: feedback bij een vraag), 005
(FR-019 tot en met FR-021: verbindingspunten, keuzemenu en verbinden in de sidebar) en 018 (keuzemenu). Gebruikt het
uploaden uit feature 002, 003 en 012 zonder het te veranderen.

**Afwijking van de requirements**: FR-15-VR zegt dat een cursist bij een fout antwoord de uitleg (feedback) uit het CMS
ziet. Door FR-007 kan een docent die uitleg bij nieuwe vragen niet invullen. De cursist ziet dan nog wel welk antwoord goed
was. De afwijking is tijdelijk, tot feedback per antwoord is gebouwd (`docs/backlog.md`), en moet nog met de stakeholder
worden afgestemd.

## Begrippen

- **Blok**: een onderdeel van een cursus op het canvas. Er zijn twee bloktypes: **videoblok** en **vraagblok**.
- **Sidebar**: het paneel naast het canvas met de instellingen van het gekozen blok.
- **"Gaat naar"-menu**: de keuzelijst in de sidebar voor het volgende blok, onder elk antwoord van een vraagblok
  en bij "Daarna" van een videoblok.
- **Keuzemenu op het canvas**: het kleine menu dat opent na het trekken van een verbinding naar een lege plek, of
  na een klik op een verbindingspunt.
- **Verbindingspunt**: de plek onder aan een blok waar een uitgaande verbinding begint.
- **Startonderdeel**: het blok waarmee de cursus begint.

## Clarifications

### Session 2026-12-23

- Q: Moeten cursisten feedback die al is opgeslagen nog blijven zien? → A: Ja, op de VR-bril en in de klassikale les,
  zoals nu. Alleen het veld in de editor verdwijnt (FR-008).
- Q: Waar klikt een docent om een ander antwoord als goed te kiezen? → A: Op het keuzerondje links van het antwoord,
  zoals nu. Het vinkje of kruisje is een los teken ernaast (FR-010).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Zien en kiezen welk antwoord goed is (Priority: P1)

Een docent opent een vraagblok en ziet in één oogopslag welk antwoord goed is en welke fout zijn, in de sidebar en
op het canvas. Met één klik maakt de docent een ander antwoord het goede.

**Why this priority**: testers wisten niet welk antwoord goed was ingesteld. Een verkeerd goed antwoord geeft
leerlingen verkeerde informatie.

**Independent Test**: maak een vraagblok met vier antwoorden, kies een ander goed antwoord en vergelijk de sidebar
met het canvas.

**Acceptance Scenarios**:

1. **Given** een vraagblok met vier antwoorden, **When** de docent het opent, **Then** is het goede antwoord als
   geheel groen met een vinkje en zijn de drie andere als geheel rood met een kruisje.
2. **Given** antwoord A is goed, **When** de docent op het keuzerondje van antwoord C klikt, **Then** is C meteen
   groen en A rood in de sidebar, en heeft op het canvas meteen alleen C de groene rand en het vinkje.
3. **Given** een docent die geen verschil tussen rood en groen ziet, **When** die het vraagblok bekijkt, **Then**
   is het goede antwoord te herkennen aan het vinkje en zijn de foute te herkennen aan het kruisje.
4. **Given** alleen het toetsenbord, **When** de docent een ander goed antwoord kiest, **Then** lukt dat en noemt
   een schermlezer welk antwoord goed is.
5. **Given** een vraagblok met opgeslagen feedback, **When** de docent het opent, aanpast en opslaat, **Then** is er
   geen veld "Feedback" en is de opgeslagen feedback niet veranderd.

---

### User Story 2 - Een video uploaden zonder de editor te verlaten (Priority: P1)

Een docent mist een video bij het vullen van een videoblok. Met een uploadknop naast het zoekveld voegt de docent
hem toe, ziet de voortgang in de lijst en kiest hem zodra hij klaar is.

**Why this priority**: testers wilden vanuit de editor uploaden. Nu moeten ze hun werk onderbreken en naar de
videobibliotheek gaan.

**Independent Test**: open een videoblok, upload een geldige en een ongeldige video, werk intussen aan een ander
blok en kies daarna de nieuwe video.

**Acceptance Scenarios**:

1. **Given** een videoblok zonder video, **When** de docent de sidebar bekijkt, **Then** staat naast het zoekveld een
   knop met een uploadicoon en de tooltip "Video uploaden".
2. **Given** die knop, **When** de docent erop klikt en een bestand kiest, **Then** volgen dezelfde stappen,
   velden en controles als in de videobibliotheek, over de editor heen.
3. **Given** een gestarte upload, **When** de docent de lijst bekijkt, **Then** staat de video er meteen in met een
   voortgangsbalk en is hij niet te kiezen.
4. **Given** alle gegevens zijn verstuurd maar de video wordt nog gecontroleerd, **When** de docent hem probeert te
   kiezen, **Then** lukt dat nog niet en is te zien dat hij wordt gecontroleerd.
5. **Given** een lopende upload, **When** die helemaal klaar is, **Then** is de video zonder verversen te kiezen en
   wordt hij niet vanzelf in het blok gezet.
6. **Given** een upload die mislukt, **When** de docent de lijst bekijkt, **Then** staat bij die video dat het mislukt
   is, waarom, en wat de docent kan doen.
7. **Given** een lopende upload en niet-opgeslagen wijzigingen, **When** de docent een ander blok opent en later
   terugkeert, **Then** is de upload doorgegaan, staat de actuele voortgang in de lijst en is er niets verloren.

---

### User Story 3 - Blokken herkennen en verbinden (Priority: P2)

Een docent herkent een videoblok en een vraagblok overal aan dezelfde kleur, hetzelfde icoon en dezelfde naam, en
kiest daarmee makkelijk waar een antwoord of video naartoe gaat.

**Why this priority**: testers dachten dat "+ Video" een video uploadt. Vaste namen, kleuren en iconen maken
duidelijk dat het om blokken gaat.

**Independent Test**: maak een cursus met beide bloktypes en een lange videonaam, en stel alle verbindingen in via
het "Gaat naar"-menu.

**Acceptance Scenarios**:

1. **Given** het canvas, **When** de docent linksonder kijkt, **Then** staan daar "+ Videoblok" en "+ Vraagblok".
2. **Given** een cursus met beide bloktypes, **When** de docent een "Gaat naar"-menu opent, **Then** toont elke regel
   het icoon in de kleur van het bloktype en de naam, zonder videoduur.
3. **Given** een blok met een naam die niet past, **When** de docent de regel aanwijst, **Then** is de met "…" afgekapte
   naam volledig te lezen.
4. **Given** een antwoord dat naar een blok gaat, **When** de docent "Geen volgend onderdeel" kiest, **Then** verdwijnt
   de verbinding meteen, ook op het canvas.
5. **Given** alleen het toetsenbord, **When** de docent een "Gaat naar"-menu opent, een blok kiest of met Escape
   sluit, **Then** lukt dat en staat de focus daarna weer op het menuveld.
6. **Given** hetzelfde blok in het "Gaat naar"-menu, de sidebar en op het canvas, **When** de docent ze vergelijkt,
   **Then** zijn kleur en icoon gelijk.

---

### User Story 4 - Rustig uitbreiden op het canvas (Priority: P2)

Een docent trekt vanaf een blok een lijn naar een lege plek en maakt daar een nieuw blok. Het canvas toont alleen
een plusje waar nog iets moet volgen.

**Why this priority**: het keuzemenu bood nieuwe en bestaande blokken door elkaar aan, terwijl een lijn trekken naar
een bestaand blok al werkt.

**Independent Test**: maak vanaf een videoblok een nieuw blok via een lege plek, verbind daarna rechtstreeks met een
bestaand blok en kijk wanneer het plusje verdwijnt.

**Acceptance Scenarios**:

1. **Given** een cursus met meerdere blokken, **When** de docent een verbinding naar een lege plek trekt, **Then**
   biedt het keuzemenu alleen "Nieuw videoblok" en "Nieuw vraagblok", met de kleur en het icoon van dat type.
2. **Given** twee blokken, **When** de docent een lijn van het ene rechtstreeks naar het andere trekt, **Then** zijn ze
   verbonden, zonder keuzemenu.
3. **Given** een videoblok zonder uitgaande verbinding, **When** de docent ernaar kijkt, **Then** staat eronder de
   cirkel met het plusje.
4. **Given** dat videoblok, **When** het een uitgaande verbinding krijgt, **Then** verdwijnt de cirkel meteen; wordt
   de verbinding weggehaald, dan komt hij terug.
5. **Given** een sidebar van blok A, **When** de docent op blok B klikt, **Then** toont de sidebar blok B.

---

### User Story 5 - Het startonderdeel vinden (Priority: P3)

Een docent opent een blok en ziet bovenaan of dit het startonderdeel is, en kan dat daar veranderen.

**Why this priority**: het vinkje stond onderaan en werd gemist. Het is een kleine verplaatsing van een bestaande
functie.

**Independent Test**: open een lang vraagblok en zet het vinkje aan zonder te scrollen.

**Acceptance Scenarios**:

1. **Given** een blok zonder open punten, **When** de docent het opent, **Then** staat "Startonderdeel" boven alle
   andere instellingen.
2. **Given** een blok met open punten, **When** de docent het opent, **Then** staat de melding bovenaan zoals nu, met
   "Startonderdeel" er direct onder.
3. **Given** blok A is het startonderdeel, **When** de docent het vinkje bij blok B aanzet, **Then** is alleen B het
   startonderdeel, ook op het canvas.

### Edge Cases

- **Het goede antwoord wordt verwijderd**: net als nu wordt een ander antwoord het goede; sidebar en canvas tonen
  dat meteen.
- **Leeg antwoord**: is ook groen of rood, met vinkje of kruisje. Een foutmelding bij een antwoord blijft te
  onderscheiden van het rood van een fout antwoord.
- **Huisstijl met rood of groen**: vinkje, kruisje en blokiconen blijven het onderscheid geven.
- **Blok zonder video of vraagtekst**: het "Gaat naar"-menu toont de bestaande vervangende naam met het icoon.
- **Twee blokken met dezelfde naam**: staan allebei in het menu, in de volgorde van de route.
- **Videoblok naar zichzelf**: staat net als nu niet in zijn eigen "Gaat naar"-menu; een vraagblok wel.
- **Nog geen video's in de bibliotheek**: de uploadknop is er ook zonder zoekveld. De tekst verwijst naar de knop en
  niet meer naar de videobibliotheek.
- **Zoekterm ingevuld tijdens een upload**: lopende en mislukte uploads blijven zichtbaar.
- **Meerdere bestanden tegelijk**: kan zoals in de videobibliotheek; elke video heeft een eigen regel. Een wachtende
  upload is als wachtend te herkennen.
- **Verbinding valt weg**: zoals in de videobibliotheek wordt opnieuw geprobeerd en is dat te zien.
- **Nieuwe video past niet bij de cursus** (360° of plat): staat na de upload in de lijst en is, net als nu, niet te
  kiezen, met de bestaande uitleg.
- **Editor verlaten of blok verwijderen tijdens een upload**: de upload gaat door. De browser waarschuwt bij het
  sluiten van het tabblad, zoals nu.
- **Klik op een verbindingspunt dat al verbonden is**: het keuzemenu biedt naast de twee nieuwe blokken alleen
  "Verbinding weghalen".
- **Verbonden videoblok zonder plusje**: vanaf de onderrand een nieuwe verbinding trekken blijft werken en vervangt
  de oude, zoals nu.

## Requirements *(mandatory)*

### Functional Requirements

**Namen**

- **FR-001**: De bloktypes MUST in alle teksten van de editor, ook in vensters en meldingen, "Videoblok" en
  "Vraagblok" heten. "Video-onderdeel" en "Vraag" als naam van een blok MUST verdwijnen. "Vraag" MUST blijven waar
  het om de vraagtekst gaat, zoals bij het veld "Vraag" en de melding "Vul de vraag in".
- **FR-002**: De knoppen linksonder op het canvas MUST "+ Videoblok" en "+ Vraagblok" heten.

**Sidebar**

- **FR-003**: De melding met wat er bij het blok nog gedaan moet worden MUST bovenaan blijven, met dezelfde werking
  en stijl.
- **FR-004**: Het vinkje "Startonderdeel" MUST direct onder die melding staan, en zonder melding boven alle andere
  instellingen. Stijl en werking MUST gelijk blijven.
- **FR-005**: De knop "Verwijderen" MUST dezelfde plek, stijl en werking houden.
- **FR-006**: Een klik op een blok MUST altijd de sidebar van dat blok tonen. Een klik op een verbindingspunt opent
  het keuzemenu en valt hier niet onder.

**Vraagblok**

- **FR-007**: Het veld "Feedback" en de uitleg erbij MUST uit de sidebar verdwijnen.
- **FR-008**: Opgeslagen feedback MUST ongewijzigd bewaard blijven, ook na aanpassen, opslaan, publiceren en kopiëren.
  Cursisten MUST die feedback blijven zien op de VR-bril en in de klassikale les, zoals nu.
- **FR-009**: In de sidebar MUST het goede antwoord als geheel groen zijn met een vinkje, en elk fout antwoord als
  geheel rood met een kruisje. De antwoordtekst MUST goed leesbaar blijven.
- **FR-010**: Links van elk antwoord MUST het bestaande keuzerondje blijven staan, waarmee de gebruiker met één klik dat
  antwoord als goed kiest. Het vinkje of kruisje MUST een los teken ernaast zijn, geen knop. Een klik in de
  antwoordtekst MUST NOT het goede antwoord veranderen. Er MUST altijd precies één goed antwoord zijn.
- **FR-011**: Op het canvas MUST het goede antwoord in het vraagblok een groene rand en het bestaande vinkje hebben.
- **FR-012**: Na het kiezen van een ander goed antwoord MUST de sidebar en het canvas dat meteen tonen, zonder opslaan.

**"Gaat naar"-menu**

- **FR-013**: Elke regel met een blok MUST het icoon in de kleur van het bloktype en de naam tonen. De gekozen waarde
  in het gesloten menu MUST dat ook tonen.
- **FR-014**: De regels en de tekst MUST groter zijn dan nu; elke regel MUST minstens 40 pixels hoog zijn.
- **FR-015** *(gewijzigd door spec 027: bij het eigen blok is de tooltip "Dit is hetzelfde blok")*: Een naam die niet past MUST worden afgekapt met "…". De volledige naam MUST te lezen zijn bij aanwijzen
  en beschikbaar zijn voor schermlezers.
- **FR-016**: Het menu MUST NOT een videoduur, zoekveld of filters tonen.
- **FR-017**: "Geen volgend onderdeel" MUST een keuze blijven, en de gekozen waarde zijn als er geen verbinding is.
- **FR-018** *(gewijzigd door spec 027: het eigen blok staat onderaan)*: Onder een antwoord en bij "Daarna" MUST het menu er hetzelfde uitzien en hetzelfde werken. Welke blokken
  erin staan en hun volgorde MUST gelijk blijven aan nu.

**Kleur en icoon per bloktype**

- **FR-019**: Elk bloktype MUST één vaste kleur en één vast icoon hebben, gelijk in het "Gaat naar"-menu, de sidebar,
  op het canvas en in het keuzemenu op het canvas.
- **FR-020**: Het bloktype MUST NOT alleen aan kleur te herkennen zijn.

**Video uploaden in het videoblok**

- **FR-021**: Naast het zoekveld MUST een knop met een uploadicoon staan, met de tooltip en toegankelijke naam "Video
  uploaden". De knop MUST er ook zijn als er nog geen video's zijn.
- **FR-022**: Uploaden vanuit het videoblok MUST dezelfde stappen, velden, controles, grenzen, meldingen en
  mogelijkheden (zoals annuleren en hervatten) hebben als in de videobibliotheek. De video MUST daarna ook in de
  videobibliotheek staan.
- **FR-023**: Een upload MUST meteen na het starten in de videolijst staan met naam en voortgangsbalk. Wachten,
  opnieuw proberen en controleren MUST te onderscheiden zijn.
- **FR-024**: Een video MUST pas te kiezen zijn als de upload en de controle helemaal klaar zijn. Dat MUST zonder
  verversen gebeuren. De video MUST NOT vanzelf in het blok worden gezet.
- **FR-025**: Een mislukte upload MUST in de lijst zichtbaar zijn met de oorzaak en wat de gebruiker kan doen, tot de
  gebruiker hem sluit.
- **FR-026**: De gebruiker MUST tijdens het uploaden in de editor kunnen doorwerken. Uploaden MUST NOT
  niet-opgeslagen wijzigingen verloren laten gaan.

**Canvas**

- **FR-027**: Het keuzemenu op het canvas MUST alleen "Nieuw videoblok" en "Nieuw vraagblok" bieden om te verbinden.
  Bestaande blokken en het zoekveld MUST uit dit menu verdwijnen. "Verbinding weghalen" MUST blijven, alleen als het
  verbindingspunt al verbonden is.
- **FR-028**: Een lijn rechtstreeks naar een bestaand blok trekken MUST blijven werken zoals nu.
- **FR-029**: Een videoblok MUST de cirkel met het plusje alleen tonen zolang er geen uitgaande verbinding is. Een
  verbinding maken, weghalen of ongedaan maken MUST dit meteen bijwerken.

**Toegankelijkheid**

- **FR-030**: Elke knop met alleen een icoon MUST een toegankelijke naam hebben die de actie noemt.
- **FR-031**: Alles in de sidebar, het "Gaat naar"-menu, het uploaden en het keuzemenu MUST met alleen het toetsenbord
  te bedienen zijn, met zichtbare focus. Ook een blok op het canvas kiezen MUST met het toetsenbord kunnen. Voor
  verbinden met een bestaand blok is het "Gaat naar"-menu de weg met het toetsenbord.
- **FR-032**: Escape MUST een open menu sluiten zonder iets te wijzigen. In de sidebar MUST de focus daarna terug naar
  het veld dat het menu opende.

### Key Entities

- **Blok**: een videoblok of vraagblok, met een naam, een plek op het canvas en eventueel de rol van startonderdeel.
- **Antwoord**: hoort bij een vraagblok, heeft een tekst, is goed of fout en gaat eventueel naar een volgend blok.
- **Feedback**: bestaande tekst bij een vraagblok; blijft bewaard, maar is niet meer te zien of te wijzigen in de
  editor.
- **Upload**: een video die wordt toegevoegd, met een naam, voortgang en toestand: wachtend, bezig, opnieuw proberen,
  in controle, klaar of mislukt.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In een usabilitytest met minstens 5 docenten wijst minstens 80% binnen 5 seconden het goede antwoord van
  een bestaand vraagblok aan.
- **SC-002**: In die test zegt minstens 80% vóór het klikken juist dat "+ Videoblok" een blok toevoegt en geen video
  uploadt.
- **SC-003**: In die test start minstens 80% zonder hulp een upload vanuit een videoblok, zonder de editor te verlaten.
- **SC-004**: In die test vindt minstens 80% binnen 10 seconden waar je het startonderdeel instelt.
- **SC-005**: Na elke wijziging van het goede antwoord tonen sidebar en canvas in alle gevallen hetzelfde goede antwoord.
- **SC-006**: Van alle bestaande cursussen met feedback is de feedback na openen, wijzigen en opslaan ongewijzigd.
- **SC-007**: Alle handelingen uit de user stories lukken met alleen het toetsenbord; een lijn trekken met de muis mag
  daarbij via het "Gaat naar"-menu.
- **SC-008**: Alle functies die niet in deze specificatie veranderen, werken na de wijziging nog.

## Assumptions

- De docent kan bestaande feedback in de editor niet meer zien of wijzigen. Nieuwe vraagblokken krijgen geen feedback.
- **Kleuren per type**: het vraagblok houdt de kleur die het op het canvas heeft. Het videoblok heeft daar nu alleen een
  kleur in het plusje; die wordt de kleur van het type. Beide volgen de huisstijl van de organisatie, zoals nu.
- "Overal" bij de namen betekent: overal in de cursuseditor, ook in meldingen die daar verschijnen. Verzamelwoorden
  zoals "onderdeel" en "Startonderdeel" blijven, net als "vragen" op cursuskaarten en in de klassikale les.
- De lijst in het videoblok toont alle uploads die in dit browsertabblad lopen, ook als ze in de videobibliotheek zijn
  gestart. De bestaande uploadknop met voortgang rechtsonder blijft.
- Bij een videoblok dat al een video heeft, verschijnt de uploadknop samen met het zoekveld, na "Wijzig".
- Blokwijzigingen worden net als nu bewaard met "Opslaan" (feature 021). Een geüploade video staat los daarvan meteen
  in de bibliotheek.
- De focus in vensters wordt in het hele CMS verbeterd, omdat het uploadvenster dezelfde basis gebruikt.
- Bestaande tests en handleidingen die oude teksten of plekken noemen, worden bijgewerkt.

**Buiten scope**: standaardvragen; zoeken en filteren in het "Gaat naar"-menu; wijzigingen aan de videobibliotheek zelf;
feedback per antwoord (`docs/backlog.md`); de topbar; de Quest-app en de klassikale les; schermen smaller dan 1024
pixels.
