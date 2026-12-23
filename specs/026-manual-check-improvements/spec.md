# Feature Specification: Verbeteringen na de handmatige controle, deel 1

**Feature Branch**: `Development` (spec-map: `specs/026-manual-check-improvements`)

**Created**: 2026-12-23

**Status**: Draft

**Input**: User description: "Verbeteringen na de handmatige controle, deel 1: inloggen, beheer, huisstijl en
videobibliotheek (spec 026)." De volledige wensen zijn verwerkt in de requirements hieronder.

**Bronnen**: de uitkomst van de handmatige controle in `docs/handmatige-controle-ui-specs.md`. Nummers zoals 4.10 verwijzen
naar dat document. `docs/requirements.docx` NFR-03 (eenvoudige taal).

**Indeling**: de user stories staan los van elkaar en zijn apart te bouwen en te testen. US8 wordt deels pas na goedkeuring
van de andere afgerond.

| Onderdeel | User story | Requirements |
|-----------|------------|--------------|
| Beschikbaarheid van een video beperken (4.15, 4.16) | US1 | FR-001 t/m FR-007 |
| Teksten op de kaart (4.10, 4.11, 4.13) | US2 | FR-008 t/m FR-015 |
| Venster "Video toevoegen" (4.8) | US3 | FR-016 t/m FR-019 |
| Uploadknop en geschiedenis | US4 | FR-020 t/m FR-026 |
| Inloggen | US5 | FR-027 t/m FR-030 |
| Huisstijl | US6 | FR-031 t/m FR-037 |
| Beheer (6.18) | US7 | FR-038 t/m FR-041 |
| Administratie | US8 | FR-042 t/m FR-050 |
| Feedback na het laten zien | US1, US3, US5, US7 | FR-053, FR-054; aangepast: FR-007, FR-016 t/m FR-018, FR-028 t/m FR-030, FR-039 |

**Buiten deze spec**: de cursuseditor en de cursusbibliotheek (5.21, 5.25, 6.10 en 6.11) komen in spec 027. Alleen de
gedeelde teksten op de kaart (US2) veranderen ook op cursuskaarten. Wat hier niet staat, blijft zoals het is.

**Past eerder gedrag aan**:

| Feature | Onderdeel | Wat verandert |
|---------|-----------|---------------|
| 001 | Scherm "Inloggen" en "Huisstijl" (`contracts/ui.md`) | Geen melding "Je bent uitgelogd."; andere knoppen om de standaard te herstellen. |
| 002 | FR-006a | De uploadknop opent altijd de uploads, nooit de bestandskiezer. |
| 003 | FR-017a | Een bevestiging alleen als een organisatie die de toegang verliest, de video in een cursus gebruikt. |
| 009 | FR-007 | Een bevestiging alleen als een organisatie die de toegang verliest, de cursus heeft overgenomen. |
| 010 | Teksten bij ontvangers (`contracts/ui.md`) | Bij beperken is het aantal overnames zelf de vraag. |
| 014 | FR-009a | Zelfde wijziging als 003 FR-017a: de beheerder volgt dezelfde regel als de eigenaar. |
| 014 | FR-009, videolijst en videovenster | De beheerder wijzigt op dezelfde kaart als in de videobibliotheek; het formulier in het venster vervalt. |
| 014 | Videolijst, videovenster en logboek | Beschikbaarheid met icoon en kleur in plaats van alleen tekst. |
| 023 | FR-014 | Geen knop "Annuleren" of "Sluiten" meer; de prullenbak slaat één bestand over, het kruisje sluit het venster. |
| 023 | FR-016, FR-019 | Gelukte uploads blijven in de geschiedenis; de uploads zijn altijd te openen. |
| 023 | FR-027 | Dat een tekst aan te passen is, is alleen nog te zien bij aanwijzen en bij focus. |
| 023 | FR-030 | Een lege titel komt zonder uitleg terug. |
| 023 | FR-037 | Zelfde wijziging als 003 FR-017a. |
| 023 | FR-045, FR-047 | Na Enter in een titel is er bewust geen zichtbare focus, tot de volgende toets. |
| 024 | FR-026 | Het potlood op cursuskaarten vervalt. |
| 025 | FR-026 | Bij een bestaande organisatie staat de waarschuwing alleen nog bij "Wachtwoord instellen". |

Bij het bouwen van een onderdeel worden de genoemde eisen in die specs aangepast, met "gewijzigd door spec 026".

## Begrippen

- **Kaart**: het blok van één video in de videobibliotheek of één cursus in de cursusbibliotheek.
- **Beschikbaarheid**: wie een video ziet. **Privé**: alleen de eigenaar. **Selectief**: de eigenaar en gekozen
  organisaties. **Publiek**: alle organisaties.
- **De toegang verliezen**: een organisatie ziet de video nu wel, en na de wijziging niet meer.
- **Uploadknop**: de ronde knop rechtsonder.
- **Uploadvenster**: het venster boven de uploadknop met de lopende, wachtende en afgeronde uploads.
- **Fout bestand**: een bestand dat in het venster "Video toevoegen" staat, maar door de controle is afgekeurd.
- **Gemarkeerd**: zichtbaar anders dan in rust, door een vlak, een rand of een focuslijn.

## Clarifications

### Session 2026-12-23

- Q: Wanneer krijgt de beheerder een waarschuwing bij het beperken van de beschikbaarheid van een video? → A: Volgens dezelfde
  regel als de eigenaar: alleen als een organisatie die de toegang verliest de video in een cursus gebruikt (FR-007).
- Q: Telt een van een andere organisatie overgenomen cursus als gebruik van de video? → A: Nee, alleen eigen cursussen tellen; een
  overgenomen cursus blijft gewoon werken (FR-003).
- Q: Telt een eigen kopie van een overgenomen cursus als gebruik, met een video die met het origineel is meegekomen? → A: Ja, een
  kopie is een eigen cursus van die organisatie (FR-003).

### Feedback na het laten zien, 2026-12-23

- Cursussen: ook daar geen waarschuwing bij minder delen, tenzij een andere organisatie de cursus echt gebruikt (FR-054).
- Venster "Video toevoegen": de knop "Annuleren"/"Sluiten" weg, alleen het kruisje rechtsboven (FR-016, FR-017).
- Beheerder: video's op precies dezelfde manier kunnen wijzigen als in de videobibliotheek, zonder "Wijzigen" (FR-053).
- Inlogscherm: niet zoveel lege ruimte; de meldingen onder het paneel (FR-028 t/m FR-030).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Alleen waarschuwen als een video echt gebruikt wordt (Priority: P1)

Een docent maakt een video Selectief of Privé. Gebruikt geen van de organisaties die de toegang verliezen de video in een
cursus, dan is de keuze meteen bewaard. Gebruikt er wel een de video, dan leest de docent eerst hoeveel organisaties dat zijn.

**Why this priority**: een waarschuwing die er bijna altijd staat, wordt niet meer gelezen. Nu mist de docent juist het
geval dat ertoe doet.

**Independent Test**: beperk een video die niemand anders gebruikt en daarna een video die organisatie B in een cursus heeft.

**Acceptance Scenarios**:

1. **Given** een Publieke video die geen andere organisatie in een cursus gebruikt, **When** de docent Privé kiest, **Then** is
   dat meteen bewaard, zonder vraag.
2. **Given** dezelfde video, **When** de docent Selectief kiest met alleen organisatie B en bevestigt, **Then** is dat meteen
   bewaard, zonder extra vraag.
3. **Given** een Publieke video die B in een cursus gebruikt, **When** de docent Privé kiest, **Then** verschijnt een
   waarschuwing dat 1 organisatie de video in een cursus gebruikt, zonder de naam van B of van de cursus.
4. **Given** die waarschuwing, **When** de docent "Annuleren" kiest, **Then** is de beschikbaarheid niet veranderd.
5. **Given** een Publieke video die B in een cursus gebruikt, **When** de docent Selectief kiest met B erbij, **Then** komt er
   geen waarschuwing, want B houdt toegang.
6. **Given** een video die alleen de eigenaar zelf in een cursus gebruikt, **When** de docent Privé kiest, **Then** komt er
   geen waarschuwing.
7. **Given** een Publieke video van A, **When** de beheerder hem Privé maakt en opslaat, **Then** komt de waarschuwing alleen als
   een andere organisatie dan A de video in een cursus gebruikt.

---

### User Story 2 - Titels en beschrijvingen rustig aanpassen op de kaart (Priority: P1)

Een docent klikt op een titel, typt een nieuwe en drukt op Enter. Het veld sluit en de kaart ziet er weer gewoon uit. Er staan
geen potloodjes meer op de kaarten.

**Why this priority**: docenten doen dit vaak, en het geldt voor de video- én de cursuskaarten. Een markering op een andere
titel wekt de indruk dat er iets verkeerd ging.

**Independent Test**: wijzig op een videokaart en een cursuskaart een titel met Enter, maak een titel leeg, en wijzig een tekst
zonder netwerk.

**Acceptance Scenarios**:

1. **Given** een open titel, **When** de docent hem wijzigt en op Enter drukt, **Then** sluit het veld, wordt de titel bewaard
   en is geen enkele titel gemarkeerd.
2. **Given** dat de kaart door de nieuwe titel van plaats verandert, **When** de lijst opnieuw gesorteerd is, **Then** is ook de
   titel die nu op die plek staat niet gemarkeerd.
3. **Given** dat de docent net op Enter drukte, **When** de docent op Tab drukt, **Then** gaat de focus zichtbaar naar het
   volgende onderdeel van dezelfde kaart, ook als die verplaatst is.
4. **Given** een open titel, **When** de docent hem leegmaakt en het veld verlaat of op Enter drukt, **Then** staat de oude titel
   er weer, zonder melding.
5. **Given** geen netwerk, **When** de docent een titel of beschrijving wijzigt, **Then** zegt de melding op de kaart dat er geen
   verbinding is, blijft de tekst staan en werkt "Opnieuw proberen" zodra er weer netwerk is.
6. **Given** een fout van de server, **When** bewaren mislukt, **Then** staat er de algemene melding van nu.
7. **Given** een video- of cursuskaart, **When** de docent een titel of beschrijving aanwijst, **Then** wordt die gemarkeerd en
   verschijnt er geen potlood.

---

### User Story 3 - Eén fout bestand overslaan (Priority: P2)

Een docent voegt vier video's toe, waarvan één fout is. Het foute bestand slaat de docent over met de prullenbak, en gaat verder
met het volgende.

**Why this priority**: nu verliest de docent met die klik ook alle goede bestanden die nog komen.

**Independent Test**: kies goede en foute bestanden door elkaar, en gebruik de prullenbak en het kruisje bij beide soorten.

**Acceptance Scenarios**:

1. **Given** een bestand met nog bestanden erna, **When** de docent de prullenbak kiest, **Then** verdwijnt alleen dat bestand
   en toont het venster het volgende.
2. **Given** het laatste bestand, **When** de docent de prullenbak kiest, **Then** sluit het venster.
3. **Given** een bestand met nog bestanden erna, **When** de docent het kruisje kiest, **Then** sluit het venster
   en wordt geen van de overige bestanden toegevoegd.
4. **Given** een al gestarte upload, **When** de docent een bestand overslaat of het venster sluit, **Then** loopt die upload door.

---

### User Story 4 - Zien wat er geüpload is (Priority: P2)

Een docent klikt op de uploadknop rechtsonder en ziet altijd de uploads: wat loopt, wat wacht en wat klaar is.

**Why this priority**: nu verdwijnt een gelukte upload na 5 seconden, en doet dezelfde knop daarna iets heel anders.

**Independent Test**: upload een video, wacht tot het uploadvenster sluit en klik op de uploadknop.

**Acceptance Scenarios**:

1. **Given** dat alle uploads gelukt zijn, **When** 5 seconden voorbij zijn, **Then** sluit het uploadvenster vanzelf, zoals nu.
2. **Given** dat het daarna gesloten is, **When** de docent op de uploadknop klikt, **Then** staan de gelukte uploads er nog en
   opent er geen bestandskiezer.
3. **Given** een vers geopend tabblad, **When** de docent op de uploadknop klikt, **Then** opent het uploadvenster met de tekst dat
   er nog geen uploads zijn.
4. **Given** dat alles klaar is en de docent het uploadvenster zelf opent, **When** er 5 seconden voorbijgaan, **Then** blijft het
   open tot de docent het sluit.
5. **Given** een geschiedenis, **When** de docent de pagina ververst of uitlogt, **Then** is de geschiedenis leeg.
6. **Given** een geschiedenis, **When** de docent een videoblok in de cursuseditor opent, **Then** staan de oude uploads daar niet
   tussen de video's.

---

### User Story 5 - Inloggen zonder verspringen (Priority: P2)

Iemand wisselt tussen de twee inlogschermen of typt een verkeerd wachtwoord. Het inlogblok blijft precies even groot en op
dezelfde plek.

**Why this priority**: iedereen komt langs dit scherm, maar het inloggen zelf werkt al.

**Independent Test**: meet het blok en de knoppen op beide schermen, met en zonder foutmelding, op een breed en een smal venster.

**Acceptance Scenarios**:

1. **Given** een ingelogde organisatie of beheerder, **When** die uitlogt, **Then** staat er op het inlogscherm geen melding over
   uitloggen.
2. **Given** een verlopen sessie, **When** het inlogscherm opent, **Then** staat er "Je sessie is verlopen. Log opnieuw in."
3. **Given** het inlogscherm van de organisatie, **When** iemand naar dat van de beheerder wisselt en terug, **Then** verandert de
   grootte en de plek van het blok, de velden en de knoppen niet.
4. **Given** een van beide schermen, **When** iemand met een verkeerd wachtwoord inlogt, **Then** verschijnt de foutmelding en
   verspringt er niets.

---

### User Story 6 - Huisstijl instellen en herstellen (Priority: P2)

Een docent kiest kleuren en een logo. De knoppen om terug te gaan staan altijd op dezelfde plek, bij het onderdeel waar ze over
gaan.

**Why this priority**: het werkt, maar het scherm verspringt en er zijn nu drie soorten knoppen om iets te herstellen.

**Independent Test**: wijzig beide kleuren en het logo, zet ze terug, en controleer dat er niets verspringt.

**Acceptance Scenarios**:

1. **Given** de standaardkleuren, **When** de docent een kleur wijzigt en opslaat, **Then** verschijnt er geen nieuwe knop en
   verspringt er niets.
2. **Given** een of twee eigen kleuren, **When** de docent de knop voor de standaardkleuren kiest, **Then** zijn beide kleuren weer
   standaard en blijft het logo zoals het is.
3. **Given** een eigen logo, **When** de docent "Terug naar NRZ-logo" kiest, **Then** staat overal het NRZ-logo en blijven de
   kleuren zoals ze zijn.
4. **Given** het scherm "Huisstijl", **When** de docent het bekijkt, **Then** staat "Terug naar NRZ-logo" helemaal rechts in de rij
   van het logo, en zijn "Standaardkleur gebruiken", "Logo verwijderen" en "Terug naar standaard" er niet meer.

---

### User Story 7 - Beheer in dezelfde vormgeving (Priority: P3)

Een beheerder herkent de beschikbaarheid van een video aan dezelfde iconen en kleuren als een organisatie. Bij een bestaande
organisatie staat de waarschuwing over doorgeven één keer.

**Why this priority**: weinig mensen gebruiken deze schermen en er gaat nu niets mis.

**Independent Test**: bekijk als beheerder een Privé, een Selectieve en een Publieke video in de lijst, het venster en het
logboek, en open een nieuwe en een bestaande organisatie.

**Acceptance Scenarios**:

1. **Given** video's met elk van de drie beschikbaarheden, **When** de beheerder de videolijst en het videovenster bekijkt,
   **Then** staan daar dezelfde iconen, kleuren en namen als bij de organisaties.
2. **Given** een kaart in de videolijst, **When** de beheerder de naam, de beschrijving of de beschikbaarheid wijzigt, **Then** gaat
   dat op de kaart zelf, op dezelfde manier als in de videobibliotheek.
3. **Given** een regel in het logboek over een gewijzigde beschikbaarheid, **When** de beheerder die leest, **Then** hebben de oude
   en de nieuwe beschikbaarheid allebei hun icoon en kleur.
4. **Given** een bestaande organisatie, **When** de beheerder haar opent, **Then** staat de waarschuwing alleen in het blok
   "Wachtwoord opnieuw instellen".
5. **Given** het formulier voor een nieuwe organisatie, **When** de beheerder het opent, **Then** staat de waarschuwing boven
   "Aanmaken", zoals nu.

---

### User Story 8 - Een eerlijke administratie van de controles (Priority: P3)

Wie de documenten leest, ziet wat met de hand is gecontroleerd, wat nog open is en wat bewust niet gedaan is.

**Why this priority**: het verandert niets aan het systeem, maar is nodig om de vijf specs te kunnen afsluiten.

**Independent Test**: vergelijk het controledocument, de backlog en de twee taken met de lijst in FR-042 t/m FR-050.

**Acceptance Scenarios**:

1. **Given** de uitkomst van de gebruiker, **When** iemand deel 1 tot en met 6 leest, **Then** is elke controle afgevinkt, open met
   een reden, vervallen of niet van toepassing.
2. **Given** dat de gebruiker US1, US2, US3 of US7 nog niet heeft goedgekeurd, **When** iemand de bijbehorende controles bekijkt,
   **Then** staan die nog open.
3. **Given** de backlog, **When** iemand de vijf specs opzoekt, **Then** staat bij elke spec wat nog open is.

---

### Edge Cases

**Beschikbaarheid**

- Meerdere organisaties verliezen de toegang, maar niet alle gebruiken de video: alleen de organisaties die beide doen tellen.
- Een organisatie gebruikt de video in meerdere cursussen: ze telt één keer.
- Alleen een verwijderde cursus of een oude versie bevat de video: dat telt niet als gebruik.
- Een organisatie heeft de video alleen in een overgenomen cursus: dat telt niet als gebruik. Past ze die cursus aan, dan telt haar
  eigen kopie wel, ook al blijft die met de video werken.
- Het gebruik kan niet worden opgehaald: de beschikbaarheid verandert niet en de docent leest dat het nu niet lukt.
- De kaart is verouderd: het actuele gebruik en de actuele beschikbaarheid tellen, niet wat de kaart toonde.
- Al Selectief, en de docent haalt één organisatie uit de lijst: dezelfde regel geldt.
- De beheerder wijzigt een video van een verwijderde organisatie: geen waarschuwing, want geen enkele organisatie ziet die video nog.

**Teksten op de kaart**

- De muis staat na Enter nog boven een titel: ook die is niet gemarkeerd tot de muis beweegt.
- De docent houdt Enter iets langer vast: dat telt als dezelfde toets. Het veld gaat niet weer open en er is niets gemarkeerd.
- Enter zonder wijziging, of met een lege titel: het veld sluit en er is niets gemarkeerd.
- Bewaren mislukt na Enter: het veld komt terug met de melding, zoals nu.
- De titel bestaat uit alleen spaties: telt als leeg.
- Een lege beschrijving van een cursus houdt de uitleg van nu; alleen de titel verandert. Een lege beschrijving van een video mag.
- De docent ging al naar een andere pagina toen bewaren mislukte: ook de korte melding noemt de verbinding als die ontbrak.
- Er is wel netwerk, maar de server geeft geen antwoord en de oorzaak is niet zeker: de algemene melding.

**Uploaden**

- Een bestand wordt nog gecontroleerd: het geldt als goed bestand tot het is afgekeurd.
- Het kruisje en Escape sluiten het hele venster, ook bij een fout bestand, zoals nu.
- De prullenbak blijft bij elk bestand alleen dat bestand weghalen.
- Een mislukte upload houdt het uploadvenster open, zoals nu. Een geannuleerde upload komt niet in de geschiedenis.
- Een nieuwe upload terwijl er een geschiedenis is: het venster opent en sluit pas weer 5 seconden nadat alles klaar is.
- Een geüploade video wordt later verwijderd: de regel blijft in de geschiedenis.

**Inloggen en huisstijl**

- Beide inlogschermen op 375 px breed, waar een melding over twee regels kan lopen: ook daar verspringt er niets.
- De melding over te veel pogingen gebruikt dezelfde plek als die over een verkeerd wachtwoord.
- Alles staat al op standaard: de herstelknoppen staan er nog, maar zijn uitgeschakeld.
- Een gekozen maar nog niet opgeslagen kleur: de knop voor de standaardkleuren zet ook die terug.
- Een ongeldige kleurcode of een geweigerd logo: de melding verschijnt zonder dat velden of knoppen verspringen.

**Beheer**

- Een oude regel in het logboek met een beschikbaarheid: krijgt dezelfde iconen.
- Een Selectieve video toont in het venster nog steeds de namen van de organisaties.
- Een video verdwijnt terwijl de beheerder hem wijzigt: de kaart verdwijnt, met de melding dat de video niet meer beschikbaar is.

## Requirements *(mandatory)*

### Functional Requirements

**Onderdeel 1: Beschikbaarheid van een video beperken (US1; 4.15 en 4.16)**

- **FR-001**: De waarschuwing "1 organisatie kan deze video daarna niet meer zien." (en de vorm voor meer organisaties) MUST voor
  video's vervallen, bij Selectief en bij Privé.
- **FR-002**: Het systeem MUST alleen om bevestiging vragen als minstens één organisatie door de wijziging de toegang verliest én
  de video in een cursus gebruikt. In alle andere gevallen MUST de keuze zonder extra vraag worden bewaard.
- **FR-003**: Een organisatie gebruikt een video als hij in een eigen, niet verwijderde cursus van haar zit: in het concept of in
  de gepubliceerde versie. Oude versies en verwijderde cursussen MUST NOT meetellen, en het gebruik door de eigenaar ook niet.
  Een cursus die een organisatie van een andere organisatie heeft overgenomen, MUST NOT meetellen: die blijft met de video werken.
  Een eigen kopie van een overgenomen cursus MUST wel meetellen, ook als de video met het origineel is meegekomen.
- **FR-004**: De waarschuwing MUST zeggen hoeveel organisaties de video in een cursus gebruiken en hem daarna niet meer zien, met
  de knoppen "Annuleren" en "Wijzigen". De opmaak blijft zoals nu.
- **FR-005**: De eigenaar MUST hooguit het aantal organisaties te weten komen. Namen van die organisaties en van hun cursussen
  MUST NOT naar de eigenaar gaan, ook niet buiten het scherm om.
- **FR-006**: De waarschuwing MUST uitgaan van het gebruik op het moment van kiezen. Is dat niet vast te stellen, dan MUST de
  beschikbaarheid ongewijzigd blijven, met een melding.
- **FR-007**: FR-001 tot en met FR-004 en FR-006 MUST ook gelden als de beheerder de beschikbaarheid van een video wijzigt.
- **FR-054**: Bij een cursus MUST het systeem, op de cursuskaart en in de editor, alleen om bevestiging vragen als minstens één
  organisatie die de cursus heeft overgenomen door de wijziging de toegang verliest. De vraag MUST zeggen hoeveel dat er zijn, dat ze
  hun huidige versie houden en dat ze geen nieuwe versies meer krijgen. Een eigen kopie telt niet mee: dat is een cursus van die
  organisatie zelf. De waarschuwing over video's die niet Publiek zijn, bij ruimer delen, MUST blijven.

**Onderdeel 2: Teksten op de kaart (US2; 4.10, 4.11 en 4.13)**

- **FR-008**: Dit onderdeel MUST gelden voor eigen videokaarten en eigen cursuskaarten.
- **FR-009**: Op de kaarten MUST NOT meer een potlood staan, ook niet bij aanwijzen of focus. Een tekst die aan te passen is, MUST
  bij aanwijzen en bij focus met het toetsenbord gemarkeerd worden.
- **FR-010**: Enter in een titel MUST het veld sluiten en een wijziging bewaren. Daarna MUST NOT een titel gemarkeerd zijn: niet
  deze, en niet een andere die door het sorteren op die plek komt. Dat geldt tot de gebruiker de muis beweegt of een toets gebruikt.
- **FR-011**: Na Enter MUST Tab naar het volgende onderdeel van dezelfde kaart gaan en Shift+Tab naar het vorige, met zichtbare
  focus, ook als de kaart van plaats is veranderd.
- **FR-012**: Een leeggemaakte titel MUST NOT worden bewaard. De oude titel MUST terugkomen zonder zichtbare melding.
- **FR-013**: Mislukt bewaren doordat er geen netwerkverbinding is, dan MUST de melding dat zeggen, met wat de gebruiker kan doen.
  Dat geldt voor titel en beschrijving, op de kaart en in de korte melding na het verlaten van de pagina.
- **FR-014**: Het systeem MUST de melding van FR-013 alleen tonen als het ontbreken van de verbinding is vastgesteld. In elk ander
  geval MUST de algemene melding van nu blijven.
- **FR-015**: Overig gedrag MUST gelijk blijven: bewaren bij het verlaten van het veld, Escape, "Opnieuw proberen", "Annuleren",
  de maximale lengtes en het melden van "Opgeslagen".

**Onderdeel 3: Venster "Video toevoegen" (US3; 4.8)**

- **FR-016**: Het venster MUST NOT een knop "Annuleren" of "Sluiten" hebben. De prullenbak MUST bij elk bestand, goed of fout, alleen
  dat bestand weghalen. Daarna MUST het venster het volgende bestand tonen, of sluiten als er geen meer is.
- **FR-017**: Het kruisje rechtsboven en Escape MUST het venster sluiten en alles wat nog komt niet toevoegen.
- **FR-018**: Overslaan en sluiten MUST NOT een al gestarte upload stoppen.
- **FR-019**: Dit MUST overal gelden waar het venster wordt gebruikt, dus ook vanuit een videoblok. De redenen bij een fout
  bestand blijven gelijk.

**Onderdeel 4: Uploadknop en geschiedenis (US4)**

- **FR-020**: Een klik op de uploadknop MUST het uploadvenster openen of sluiten, en MUST NOT de bestandskiezer openen.
- **FR-021**: Het uploadvenster MUST de lopende, wachtende, mislukte en gelukte uploads van dit tabblad tonen. Zijn die er niet,
  dan MUST er een korte tekst staan dat er nog geen uploads zijn.
- **FR-022**: Een gelukte upload MUST in de geschiedenis blijven tot de gebruiker de regel sluit, de pagina ververst, het tabblad
  sluit of uitlogt. Na uitloggen MUST NOT een volgende gebruiker van het tabblad de geschiedenis zien.
- **FR-023**: Het uploadvenster MUST 5 seconden nadat alle uploads gelukt zijn vanzelf sluiten, zoals nu. Een venster dat de
  gebruiker daarna zelf opent, MUST NOT vanzelf sluiten.
- **FR-024**: Op de videobibliotheek MUST de uploadknop altijd te zien zijn. Op andere pagina's MUST hij er alleen zijn zolang er
  een upload loopt, wacht of mislukt is, en tot het uploadvenster na het slagen gesloten is.
- **FR-025**: De geschiedenis MUST NOT de voortgangsring, de waarschuwing bij het sluiten van het tabblad of de videolijst in een
  videoblok beïnvloeden.
- **FR-026**: De naam van de uploadknop voor tooltip en schermlezer MUST zeggen dat hij uploads toont of verbergt.

**Onderdeel 5: Inloggen (US5)**

- **FR-027**: De melding "Je bent uitgelogd." MUST van beide inlogschermen verdwijnen. "Je sessie is verlopen. Log opnieuw in."
  MUST blijven.
- **FR-028**: Het inlogblok MUST op beide schermen, bij dezelfde vensterbreedte, even groot zijn en op dezelfde plek staan. Logo,
  velden en knoppen MUST op dezelfde hoogte staan.
- **FR-029**: Het verschijnen, veranderen en verdwijnen van een melding op het inlogscherm MUST NOT het blok, de velden of de
  knoppen laten verspringen. Dat geldt voor de foutmeldingen en voor de melding over de verlopen sessie, vanaf 375 px breed.
  Een melding MUST onder het blok staan, en in het blok MUST geen lege ruimte voor meldingen zijn vrijgehouden.
- **FR-030**: "Wachtwoord vergeten? Neem contact op met de beheerder." MUST op het scherm van de organisatie blijven en MUST NOT
  op dat van de beheerder komen. De regel staat onder het blok, zodat de twee blokken even groot zijn. Het inloggen zelf verandert niet.

**Onderdeel 6: Huisstijl (US6)**

- **FR-031**: De knop "Standaardkleur gebruiken" per kleur MUST vervallen. Eén knop "Standaardkleuren gebruiken" MUST beide kleuren
  terugzetten naar de standaard, zonder het logo te veranderen.
- **FR-032**: Die knop MUST altijd op dezelfde plek in het blok "Kleuren" staan, en uitgeschakeld zijn als beide kleuren al
  standaard zijn en er geen andere kleur is ingevuld.
- **FR-033**: De knop "Terug naar standaard" onderaan MUST vervallen.
- **FR-034**: Helemaal rechts in de rij van het logo MUST een knop "Terug naar NRZ-logo" staan. Die vervangt "Logo verwijderen" en
  zet alleen het logo terug.
- **FR-035**: Die knop MUST er altijd staan, en uitgeschakeld zijn als het NRZ-logo al in gebruik is.
- **FR-036**: Kiezen, opslaan of terugzetten van een kleur of logo, en meldingen daarover, MUST NOT velden, knoppen of blokken op
  het scherm laten verspringen. Dit geldt voor de pagina zelf; in de bovenbalk mag de naam van de organisatie meeschuiven met een
  breder of smaller logo.
- **FR-037**: Terugzetten MUST meteen gelden, zonder extra vraag, met een korte melding dat het gelukt is.

**Onderdeel 7: Beheer (US7; 6.18)**

- **FR-038**: Bij een bestaande organisatie MUST de waarschuwing "Geef de organisatiecode en het wachtwoord zelf door aan de
  organisatie." alleen in het blok "Wachtwoord opnieuw instellen" staan, direct boven "Wachtwoord instellen". Bij een nieuwe
  organisatie MUST hij direct boven "Aanmaken" blijven.
- **FR-039**: De beheerkant MUST de beschikbaarheid van een video tonen met hetzelfde icoon, dezelfde kleur en dezelfde naam als
  bij de organisaties: in de videolijst, in het videovenster en in het logboek.
- **FR-040**: Bij een wijziging in het logboek MUST zowel de oude als de nieuwe beschikbaarheid zo getoond worden, met een
  zichtbare richting van oud naar nieuw. Dat geldt ook voor bestaande regels.
- **FR-041**: In het venster en het logboek MUST naast het icoon de naam (Privé, Selectief of Publiek) als tekst staan. Op de kaart is
  het de knop van de videobibliotheek, met de naam in de tooltip. De namen van de organisaties MUST in het venster blijven staan.
- **FR-053**: De beheerder MUST de naam, de beschrijving en de beschikbaarheid van elke actieve video op de kaart kunnen wijzigen, met
  dezelfde bediening en meldingen als in de videobibliotheek, en daar ook kunnen verwijderen. Een knop of formulier "Wijzigen" is er
  niet meer. Bij Selectief MUST de beheerder elke actieve organisatie behalve de eigenaar kunnen kiezen. Het gebruik in cursussen, de
  uploaddatum en "Bekijken" (het venster met de cursussen) MUST op de kaart blijven. Een verwijderde video MUST alleen te bekijken zijn.

**Onderdeel 8: Administratie (US8)**

- **FR-042**: In `docs/handmatige-controle-ui-specs.md` MUST elke controle uit deel 1 tot en met 6 worden afgevinkt, behalve 3.7,
  4.8, 4.10, 4.11, 4.13, 4.15, 4.16, 5.4, 5.21, 5.25, 6.10, 6.11 en 6.18.
- **FR-043**: 4.8, 4.10, 4.11, 4.13, 4.15, 4.16 en 6.18 MUST pas worden afgevinkt als ze gebouwd zijn en de gebruiker ze heeft
  goedgekeurd. 5.21, 5.25, 6.10 en 6.11 MUST open blijven, met een verwijzing naar spec 027.
- **FR-044**: 3.7 MUST als vervallen worden genoteerd: er was geen foutmelding te zien en die is niet nodig. Er wordt niets voor
  gebouwd. 5.4 MUST als niet van toepassing worden genoteerd: het project wordt nog niet gebruikt en er zijn geen oude cursussen.
- **FR-045**: De tekst van elke controle die door deze spec verandert, MUST bij de nieuwe werking passen, ook als hij al is
  afgevinkt (zoals 2.5 en 4.17). Bij een al afgevinkte controle MUST dan staan dat de tekst door spec 026 is gewijzigd, en dat de
  nieuwe werking nog niet is bevestigd, tot de gebruiker die heeft goedgekeurd. Bij 6.3 MUST staan dat een al overgenomen cursus meteen het venster van de overgenomen cursus opent.
- **FR-046**: Deel 7 en deel 8 MUST uit het document verdwijnen, net als de verwijzingen ernaar in `docs/backlog.md`. Deel 9 MUST
  open blijven, met zijn nummer, en in `docs/backlog.md` staan.
- **FR-047**: In `docs/backlog.md` MUST bij elk van de specs 021 tot en met 025 staan wat gedaan is en wat nog open is.
- **FR-048**: Bij T030 (spec 025) en T044 (spec 023) MUST de uitkomst staan, met wat niet is gedaan: de controles met alleen het
  toetsenbord, de schermbreedtes en de punten uit deel 9 die bij die spec horen. Een taak MUST pas worden afgevinkt als de uitkomst
  erbij staat en de controles van die spec die op goedkeuring wachten, zijn goedgekeurd.
- **FR-049**: `docs/backlog.md` MUST een nieuw idee krijgen: "Organisatiecode en wachtwoord meteen naar de organisatie mailen
  (misschien)". Daarbij staat wat uit te zoeken is: er is geen e-mailadres per organisatie en geen mailverzending, en een link om
  zelf een wachtwoord in te stellen is veiliger dan een wachtwoord in een mail. Het MUST NOT in deze spec gebouwd worden.
- **FR-050**: Niets MUST als gecontroleerd worden genoteerd dat niet is gecontroleerd.

**Algemeen**

- **FR-051**: Alle nieuwe en gewijzigde onderdelen MUST met het toetsenbord te bedienen zijn. Meldingen over mislukken MUST ook
  door een schermlezer worden gemeld.
- **FR-052**: De werkwijze voor UI-specs MUST gelden, ook voor de kleine wijziging op de server: eerst het resultaat laten zien en
  de feedback verwerken, en pas na akkoord van de gebruiker de hele testsuite draaien.

### Key Entities

- **Gebruik van een video door andere organisaties**: het aantal organisaties dat door een gekozen beschikbaarheid de toegang
  verliest en de video in een cursus gebruikt. Wordt op het moment zelf bepaald en niet bewaard.
- **Uploadgeschiedenis**: de uploads van dit tabblad sinds het laden van de pagina, met naam en uitkomst. Wordt niet bewaard.

Er komen geen nieuwe gegevens in de database.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Bij 100% van de wijzigingen waarbij geen organisatie die de toegang verliest de video gebruikt, verschijnt geen vraag.
  Bij 100% van de wijzigingen waarbij dat wel zo is, verschijnt hij wel, met het juiste aantal.
- **SC-002**: De waarschuwing en het antwoord van de server bevatten 0 namen of andere gegevens van organisaties en cursussen, alleen
  het aantal.
- **SC-003**: Na Enter in een titel zijn er 0 gemarkeerde titels, op video- en cursuskaarten, ook als de kaart verplaatst.
- **SC-004**: Op de video- en cursuskaarten staan 0 potloodjes, in rust, bij aanwijzen en bij focus.
- **SC-005**: Van een selectie met goede en foute bestanden kan een docent elk goed bestand uploaden zonder opnieuw te kiezen, ook
  na het overslaan van elk fout bestand.
- **SC-006**: Een gelukte upload is met één klik terug te vinden zolang het tabblad open is.
- **SC-007**: Het inlogblok, de velden en de knoppen verschuiven 0 pixels bij wisselen tussen de schermen en bij elke melding, op 375
  en 1366 px breed.
- **SC-008**: Op de pagina "Huisstijl", zonder de bovenbalk, verschuiven velden en knoppen 0 pixels bij kiezen, opslaan en
  terugzetten, op 375 en 1366 px breed.
- **SC-009**: Op alle plekken aan de beheerkant (lijst, venster, logboek) is elke beschikbaarheid te herkennen aan
  hetzelfde icoon en dezelfde kleur als bij de organisaties.
- **SC-010**: Van de 85 controles in deel 1 tot en met 6 zijn er na goedkeuring 79 afgevinkt, 4 open voor spec 027, 1 vervallen en
  1 niet van toepassing.
- **SC-011**: De gebruiker keurt de controles 4.8, 4.10, 4.11, 4.13, 4.15, 4.16 en 6.18 goed.

## Assumptions

- De uploadgeschiedenis geldt voor het open tabblad en is na verversen leeg (aanname van de gebruiker). Ze is ook na uitloggen leeg,
  omdat een andere organisatie op dezelfde computer kan inloggen. Verloopt de sessie en logt dezelfde organisatie in hetzelfde tabblad
  weer in, dan blijft ze staan; bij een andere organisatie is ze leeg.
- Wie organisaties één voor één weghaalt, kan uit het aantal afleiden of die ene organisatie de video gebruikt. Dat hoort bij de
  regel en is aanvaard. Namen van cursussen zijn nooit te achterhalen.
- Bestanden kiezen kan nog steeds met de knop in het sleepvlak en met de uploadknop in een videoblok.
- De uploadknop blijft op andere pagina's dan de videobibliotheek verborgen als er niets loopt, zoals nu.
- "Geen netwerk" is alleen vast te stellen als het apparaat zelf zegt dat er geen verbinding is. Een server die niet antwoordt, valt
  onder de algemene melding.
- FR-013 gaat over teksten op de kaart. Andere meldingen, zoals bij de beschikbaarheid, veranderen niet.
- Alleen een lege titel komt zonder uitleg terug. De uitleg bij een lege cursusbeschrijving en bij een lege titel in de cursuseditor
  (5.27) blijft.
- Zonder potlood is op een aanraakscherm niet te zien dat een tekst aan te passen is. Dat is aanvaard; tikken werkt wel.
- De herstelknoppen op "Huisstijl" vragen niet om bevestiging, net als de knoppen die ze vervangen. Het verwijderde logo is daarna
  opnieuw te uploaden.
- De exacte tekst "Standaardkleuren gebruiken" is een voorstel; de gebruiker beoordeelt die bij het laten zien.
- Het gebruik van een video wordt met dezelfde regels bepaald als in het overzicht van de beheerder (spec 014), behalve dat
  overgenomen cursussen hier niet meetellen (FR-003). Dat overzicht zelf verandert niet.
- Het controledocument houdt zijn nummering, zodat verwijzingen naar deel 9 blijven kloppen.
