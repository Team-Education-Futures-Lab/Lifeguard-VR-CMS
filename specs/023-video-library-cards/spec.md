# Feature Specification: Videobibliotheek: slepen, uploaden en aanpassen op de card

**Feature Branch**: `Development` (spec-map: `specs/023-video-library-cards`)

**Created**: 2026-12-23

**Status**: Draft

**Input**: User description: "Verbeter de bestaande videobibliotheek. Dit is een aanpassing van een werkend systeem.
Gebruikers zijn docenten met enige technische ervaring, geen experts. In usabilitytests wilden testers video's slepen,
wisten ze niet dat meerdere uploads tegelijk kunnen, verdween de uploadvoortgang te snel en waren er te veel klikken
nodig om een video aan te passen." De volledige wensen (drag-and-drop, venster 'Video toevoegen', uploadvoortgang, één
upload voor bibliotheek en cursuseditor, videocards, acceptatiecriteria en scope) zijn verwerkt in de requirements
hieronder.

**Bronnen**: `docs/requirements.docx` FR-13 (video's toevoegen, bekijken en verwijderen), FR-14 (centrale
videobibliotheek en beschikbaarheid) en FR-19 (360° en plat).

**Past eerder gedrag aan**:

| Feature | Onderdeel | Wat verandert |
|---------|-----------|---------------|
| 002 | FR-006a | De voortgang klapt open zodra de gebruiker een upload toevoegt en klapt niet meer na 4 seconden dicht. |
| 002 | FR-013 | Een ongeldige video houdt alleen zijn eigen stap tegen, niet de andere video's. |
| 002 | FR-014 | De reden van een weigering staat in het voortgangsvenster, niet meer in een losse melding midden in het scherm. |
| 003 | FR-002, FR-003 | Beschikbaarheid is een dropdown en begint in het venster altijd op Privé. |
| 003 | FR-012, FR-012a | Het videovenster vervalt; aanpassen gebeurt op de card. |
| 003 | FR-017a | De bevestiging bij beperken blijft, met een kortere tekst. |
| 003 | FR-024 | Sorteren op uploaddatum vervalt; de standaardvolgorde wordt Naam (A–Z). |
| 003, 009, 014 | Namen van de beschikbaarheid | Overal in het CMS Privé, Selectief en Publiek. |
| 022 | FR-022, FR-023 | Uploaden vanuit het videoblok volgt het vernieuwde venster en de vernieuwde voortgang. |

**Andere namen dan in de requirements**: FR-14 noemt de keuzes "algemeen beschikbaar", "selectief beschikbaar" en
"alleen eigen organisatie", en FR-09 gebruikt die namen ook voor cursussen. Het hele CMS gebruikt voortaan Publiek,
Selectief en Privé, zoals de cursuseditor. De betekenis verandert niet. FR-14 noemt ook sorteren op uploaddatum; dat
vervalt voor docenten. De requirements moeten hierop worden aangepast.

## Begrippen

- **Card**: het blok van één video in de videobibliotheek.
- **Titel**: de naam van een video. Op het scherm heet dit "Naam", zoals nu; in dit document "titel" of "naam".
- **Sleepvlak**: het vlak rechts op de pagina van de videobibliotheek waar je bestanden loslaat.
- **Venster "Video toevoegen"**: het venster waarin je gekozen bestanden een naam, beschrijving en beschikbaarheid geeft.
- **Stap**: het deel van dat venster dat over één video gaat.
- **Voortgangsvenster**: het venster rechtsonder met alle uploads van dit browsertabblad.
- **Beschikbaarheid**: wie een video ziet. **Privé**: alleen de eigen organisatie. **Selectief**: de eigen organisatie
  en gekozen organisaties. **Publiek**: alle organisaties.
- **Eigen video**: een video die de organisatie van de gebruiker heeft geüpload.

## Clarifications

### Session 2026-12-23

- Q: Blijft sorteren op uploaddatum in de videobibliotheek, nu de datum niet meer op de card staat? → A: Nee, dat
  verdwijnt ook (FR-040).
- Q: Waar gelden de namen Privé, Selectief en Publiek? → A: Overal in het CMS, precies hetzelfde. "Algemeen beschikbaar"
  en de andere oude namen komen nergens meer voor, ook niet in de cursusbibliotheek en de beheeromgeving (FR-039).
- Q: In welke volgorde staan de video's als de docent de bibliotheek opent? → A: Naam (A–Z). Een nieuwe video komt op zijn
  plek in het alfabet (FR-040).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Video's slepen en stap voor stap toevoegen (Priority: P1)

Een docent sleept een of meer video's naar de videobibliotheek, of kiest ze met een knop. In een venster vult de docent
per video de gegevens in en start meteen de upload, zonder lange lijst.

**Why this priority**: testers probeerden te slepen en wisten niet dat meerdere video's tegelijk kunnen. Toevoegen is
het begin van al het andere werk.

**Independent Test**: sleep drie geldige video's en één niet-ondersteund bestand naar het sleepvlak en voeg de video's
toe. Herhaal dit met de knop en alleen het toetsenbord.

**Acceptance Scenarios**:

1. **Given** de videobibliotheek, **When** de docent de pagina opent, **Then** staat rechts een sleepvlak met "Sleep
   video's hierheen", een knop om bestanden te kiezen en de uitleg dat meerdere video's tegelijk kunnen.
2. **Given** de docent sleept een bestand boven de pagina, **When** het nog niet is losgelaten, **Then** is het
   sleepvlak duidelijk gemarkeerd als plek om los te laten.
3. **Given** drie geldige video's, **When** de docent ze loslaat of met de knop kiest, **Then** opent in beide gevallen
   hetzelfde venster "Video toevoegen" bij de eerste video, met "1 van 3".
4. **Given** stap "1 van 3", **When** de docent op "Uploaden" klikt, **Then** start de upload van die video en toont het
   venster meteen "2 van 3".
5. **Given** de laatste stap, **When** de docent op "Uploaden" klikt, **Then** start die upload en sluit het venster.
6. **Given** twee geldige video's en een document, **When** de docent ze samen loslaat, **Then** opent het venster met
   twee stappen en staat er welk bestand is geweigerd en waarom.
7. **Given** alleen niet-ondersteunde bestanden, **When** de docent ze loslaat, **Then** opent er geen venster en staat
   er per bestand waarom het is geweigerd.
8. **Given** een stap, **When** de docent de beschikbaarheid bekijkt, **Then** is dat een dropdown met Privé, Selectief
   en Publiek, met icoon en kleur, en is Privé gekozen.
9. **Given** stap "1 van 3", **When** de docent op de rode prullenbak klikt, **Then** verdwijnt die video uit de lijst en
   toont het venster de volgende video met "1 van 2".

---

### User Story 2 - Zien hoe het met uploads gaat (Priority: P1)

Een docent ziet tijdens het uploaden steeds hoever elke video is, heeft tijd om te zien dat het gelukt is en mist geen
mislukte upload.

**Why this priority**: de voortgang verdween in de tests te snel, waardoor testers niet wisten of hun upload gelukt was.

**Independent Test**: upload twee geldige video's en meet wanneer het voortgangsvenster sluit. Herhaal dit met een
video die de server weigert.

**Acceptance Scenarios**:

1. **Given** een venster "Video toevoegen", **When** de docent een upload start, **Then** opent het voortgangsvenster en
   blijft het open zolang uploads lopen of wachten.
2. **Given** alle uploads zijn gelukt, **When** er 5 seconden voorbij zijn, **Then** sluit het voortgangsvenster vanzelf.
3. **Given** die 5 seconden lopen, **When** de docent een nieuwe upload start, **Then** blijft het venster open en begint
   het wachten opnieuw nadat ook die upload gelukt is.
4. **Given** drie uploads waarvan er één mislukt, **When** de andere twee klaar zijn, **Then** blijft het venster open en
   staat bij de mislukte video wat er misging en wat de docent kan doen.
5. **Given** een lopende upload, **When** de docent het voortgangsvenster sluit, **Then** gaat de upload door en is het
   venster weer te openen.
6. **Given** een gesloten voortgangsvenster, **When** een upload mislukt, **Then** opent het venster opnieuw met de reden.

---

### User Story 3 - Een video aanpassen op de card (Priority: P1)

Een docent past de titel, beschrijving of beschikbaarheid van een eigen video aan op de card zelf, zonder een ander
scherm te openen.

**Why this priority**: testers hadden te veel klikken nodig om een video aan te passen.

**Independent Test**: wijzig van een eigen video de titel, beschrijving en beschikbaarheid, ververs de pagina en
controleer de waarden. Bekijk daarna een video van een andere organisatie.

**Acceptance Scenarios**:

1. **Given** een eigen video, **When** de docent de titel op de card aanpast en het veld verlaat, **Then** wordt de titel
   zonder knop "Opslaan" bewaard en staat er kort op de card dat het gelukt is.
2. **Given** een eigen video, **When** de docent de titel leegmaakt en het veld verlaat, **Then** wordt er niets bewaard,
   komt de oude titel terug en staat er waarom.
3. **Given** een storing, **When** het opslaan mislukt, **Then** staat dat op de card, blijft de ingetypte tekst staan en
   kan de docent het opnieuw proberen.
4. **Given** een lange titel en beschrijving, **When** de docent de bibliotheek bekijkt, **Then** zijn ze afgekapt met "…"
   en is de card even hoog als de andere; **When** de docent ze aanpast, **Then** is de hele tekst te zien.
5. **Given** een eigen video die Privé is, **When** de docent op het icoon klikt en Publiek kiest, **Then** is dat meteen
   bewaard en toont de card de wereldbol in groen.
6. **Given** een eigen video, **When** de docent Selectief kiest, **Then** kan de docent organisaties aanvinken en staat
   erbij dat de eigen organisatie toegang houdt; de wijziging geldt pas als er minstens één organisatie is bevestigd.
7. **Given** een publieke video, **When** de docent Privé kiest terwijl andere organisaties daardoor toegang verliezen,
   **Then** vraagt een korte, opvallende waarschuwing eerst om bevestiging; bij annuleren verandert er niets.
8. **Given** een video van een andere organisatie, **When** de docent de card bekijkt, **Then** zijn titel en beschrijving
   niet aan te passen en is er geen beschikbaarheid en geen "Verwijderen".
9. **Given** een eigen video, **When** de docent op de rode knop "Verwijderen" klikt, **Then** wordt de video pas
   verwijderd na een bevestiging met de naam van de video.

---

### User Story 4 - Hetzelfde uploaden vanuit de cursuseditor (Priority: P2)

Een docent die vanuit een videoblok uploadt, krijgt precies hetzelfde venster, dezelfde voortgang en dezelfde meldingen
als in de videobibliotheek, en blijft in de editor.

**Why this priority**: uploaden vanuit de editor bestaat al (feature 022). De winst is dat docenten één manier leren en
dat beide plekken niet uit elkaar gaan lopen.

**Independent Test**: voer in de videobibliotheek en in de cursuseditor dezelfde uploads uit (geldig, ongeldig,
mislukt) en vergelijk venster, voortgang en meldingen.

**Acceptance Scenarios**:

1. **Given** een videoblok, **When** de docent op de uploadknop klikt en drie video's kiest, **Then** opent hetzelfde
   venster "Video toevoegen" met "1 van 3", over de editor heen.
2. **Given** een gestarte upload, **When** de docent de videolijst van het blok bekijkt, **Then** staat de video er
   meteen in met een voortgangsbalk en is hij nog niet te kiezen.
3. **Given** die upload, **When** hij helemaal klaar is, **Then** is de video zonder verversen te kiezen.
4. **Given** niet-opgeslagen wijzigingen in de cursus, **When** de docent een of meer video's uploadt, **Then** blijft de
   docent in de editor en gaat er niets verloren.
5. **Given** dezelfde ongeldige video, **When** de docent hem op beide plekken probeert toe te voegen, **Then** is de
   melding gelijk.
6. **Given** de cursuseditor, **When** de docent de sidebar bekijkt, **Then** is daar geen sleepvlak.

### Edge Cases

- **Loslaten naast het sleepvlak**: er wordt niets toegevoegd en de browser opent het bestand niet; de docent blijft op
  de pagina.
- **Een map, tekst of afbeelding uit een andere website slepen**: wordt geweigerd met uitleg, of genegeerd als er geen
  bestand in zit.
- **Slepen terwijl er een venster open is**: het sleepvlak doet dan niets.
- **Bestand met de juiste extensie dat toch niet bruikbaar is** (te groot, verkeerd opgeslagen, te hoge resolutie): krijgt
  een eigen stap met de reden. "Uploaden" is daar uit; met de prullenbak gaat de docent verder.
- **Bestand wordt nog gecontroleerd**: de stap toont dat en "Uploaden" wacht op de uitkomst.
- **Venster sluiten bij stap 2 van 3**: de gestarte upload van video 1 gaat door; video 2 en 3 worden niet toegevoegd.
- **Laatste video met de prullenbak weggehaald**: het venster sluit.
- **Een upload mislukt terwijl het venster nog open is**: het venster en de ingevulde gegevens blijven staan.
- **Geannuleerde upload**: telt niet als mislukt en houdt het voortgangsvenster niet open.
- **Verbinding valt weg**: er wordt opnieuw geprobeerd, zoals nu, en dat is te zien. Het venster blijft open.
- **Geen andere organisaties**: Selectief is niet te kiezen, met uitleg.
- **Alle gekozen organisaties zijn verwijderd**: de card blijft Selectief tonen; bij openen staat er dat niemand anders de
  video nog ziet.
- **Titel met alleen spaties**: telt als leeg.
- **Beschrijving leegmaken**: mag en wordt bewaard.
- **Geen wijziging**: een veld openen en verlaten slaat niets op en toont geen melding.
- **Zoeken, filteren of sorteren op naam**: een card verspringt of verdwijnt niet terwijl de docent hem aanpast.
  Na het bewaren van een nieuwe titel mag de card naar zijn nieuwe plek gaan; de focus gaat dan mee.
- **Bibliotheek ververst door een voltooide upload**: tekst die de docent op dat moment typt, blijft staan.
- **Video intussen verwijderd door een collega**: de docent leest dat de video niet meer beschikbaar is en de card
  verdwijnt.
- **Twee collega's passen dezelfde video aan**: de laatste wijziging geldt, per veld. Een wijziging van de titel zet een
  nieuwere beschrijving of beschikbaarheid niet terug.
- **Pagina verlaten met een onbewaarde tekst**: binnen het CMS wordt de tekst eerst bewaard; bij het sluiten van het
  tabblad waarschuwt de browser.

## Requirements *(mandatory)*

### Functional Requirements

**Slepen en kiezen**

- **FR-001**: Rechts op de pagina van de videobibliotheek MUST een sleepvlak staan met de tekst "Sleep video's hierheen",
  een knop om bestanden te kiezen en de uitleg dat meerdere video's tegelijk kunnen. Het MUST er ook zijn als er nog geen
  video's zijn.
- **FR-002**: Zodra de gebruiker een bestand boven de pagina sleept, MUST het sleepvlak zichtbaar gemarkeerd zijn. Boven
  het sleepvlak zelf MUST te zien zijn dat loslaten daar werkt. De markering MUST NOT alleen uit kleur bestaan.
- **FR-003**: Bestanden naast het sleepvlak loslaten MUST NOT de pagina verlaten of een bestand openen.
- **FR-004**: Gesleepte en gekozen bestanden MUST hetzelfde venster "Video toevoegen" openen, met dezelfde controles.
- **FR-005**: Een bestand van een niet-ondersteund type MUST direct worden geweigerd, met de bestandsnaam, de reden en
  welk type wel kan. Ondersteunde bestanden uit dezelfde selectie MUST gewoon doorgaan.

**Venster "Video toevoegen"**

- **FR-006**: Elke video MUST een eigen stap hebben. Er MUST altijd maar één video tegelijk in het venster staan.
- **FR-007**: Bij meer dan één video MUST zichtbaar zijn bij welke video de gebruiker is, in de vorm "2 van 3". Gestarte
  uploads tellen mee; weggehaalde video's niet.
- **FR-008**: Een stap MUST de naam, beschrijving, beschikbaarheid, bestandsgegevens, een voorbeeldbeeld en het soort
  video (360° of plat) tonen, met de bestaande grenzen en teksten.
- **FR-009**: "Uploaden" MUST alleen de video van die stap starten en daarna meteen de volgende stap tonen. Na de laatste
  stap MUST het venster sluiten. De gebruiker MUST NOT op een upload hoeven wachten om door te gaan.
- **FR-010**: "Uploaden" MUST uit staan zolang de video van die stap wordt gecontroleerd of ongeldig is, of zolang bij
  Selectief geen organisatie is gekozen. De reden MUST in de stap staan.
- **FR-011**: Beschikbaarheid MUST een dropdown zijn met Privé, Selectief en Publiek, met dezelfde namen, iconen en
  kleuren als in de cursuseditor. Elke video MUST op Privé beginnen.
- **FR-012**: Bij Selectief MUST de gebruiker in dezelfde stap de organisaties kiezen, met de tekst dat de eigen
  organisatie toegang houdt.
- **FR-013**: Elke stap MUST een rode prullenbak hebben die de video uit de lijst haalt en de volgende video toont.
  Is er geen volgende video, dan MUST het venster sluiten. Het kruisje in de stap MUST verdwijnen.
- **FR-014**: Het venster sluiten of annuleren MUST gestarte uploads laten doorgaan en de overige video's niet toevoegen.
  Dat gaat met het kruisje; er is geen knop "Annuleren". Eén video overslaan gaat met de prullenbak (gewijzigd door spec 026).

**Uploadvoortgang**

- **FR-015**: Het voortgangsvenster MUST opengaan zodra de gebruiker een upload toevoegt, op elke pagina van het CMS. Begint een
  wachtende upload later vanzelf, dan MUST een venster dat de gebruiker heeft gesloten dicht blijven.
- **FR-016**: Het MUST open blijven tot de gebruiker het sluit, of tot 5 seconden nadat alle uploads zijn gelukt. Een
  nieuwe upload in die 5 seconden MUST het aftellen stoppen. Gelukte uploads MUST daarna in de geschiedenis van het tabblad
  blijven, en een venster dat de gebruiker zelf opent, MUST NOT vanzelf sluiten (gewijzigd door spec 026).
- **FR-017**: Zolang er een mislukte upload in staat, MUST NOT het voortgangsvenster vanzelf sluiten. Bij die upload MUST
  staan wat er misging en wat de gebruiker kan doen.
- **FR-018**: Mislukt een upload terwijl het voortgangsvenster gesloten is, dan MUST het weer opengaan. De losse melding
  midden in het scherm MUST vervallen.
- **FR-019**: Het voortgangsvenster sluiten MUST NOT een upload stoppen. De gebruiker MUST het weer kunnen openen, in de
  videobibliotheek altijd (gewijzigd door spec 026).
- **FR-020**: Het voortgangsvenster MUST NOT de knoppen en velden van het venster "Video toevoegen" bedekken.
- **FR-021**: Wachten, bezig, opnieuw proberen, controleren, gelukt en mislukt MUST van elkaar te onderscheiden zijn.
  Annuleren, hervatten en de wachtrij MUST blijven werken zoals nu.

**Eén upload voor bibliotheek en cursuseditor**

- **FR-022**: De uploadknop in het videoblok MUST hetzelfde venster openen als de videobibliotheek, met dezelfde stappen,
  velden, dropdown, prullenbak, controles, voortgang en foutmeldingen.
- **FR-023**: Beide plekken MUST één gedeeld geheel gebruiken, geen kopie: een wijziging aan het venster, de upload, de
  voortgang of de meldingen MUST vanzelf op beide plekken gelden.
- **FR-024**: Uploaden vanuit de cursuseditor MUST de gebruiker in de editor laten en MUST NOT niet-opgeslagen wijzigingen
  verloren laten gaan.
- **FR-025**: Nieuwe video's MUST direct na het starten in de lijst van het videoblok staan met een voortgangsbalk, en
  MUST pas te kiezen zijn als de upload en de controle klaar zijn, zonder verversen.
- **FR-026**: De cursuseditor MUST NOT een sleepvlak hebben.

**Card: titel en beschrijving**

- **FR-027**: Titel en beschrijving van een eigen video MUST op de card zelf aan te passen zijn. Dat dit kan, MUST
  te zien zijn bij aanwijzen en bij focus; er is geen potlood (gewijzigd door spec 026).
- **FR-028**: Een wijziging MUST automatisch worden bewaard zodra de gebruiker het veld verlaat; bij de titel ook met
  Enter. Escape MUST de wijziging ongedaan maken zonder te bewaren.
- **FR-029**: Na het bewaren MUST de card kort tonen dat het gelukt is. Mislukt het, dan MUST de card dat tonen tot de
  gebruiker het opnieuw probeert of annuleert, en MUST de ingetypte tekst blijven staan.
- **FR-030**: Een lege titel MUST NOT worden bewaard; de vorige titel MUST terugkomen, zonder uitleg (gewijzigd door spec 026). De bestaande maximale
  lengtes van titel en beschrijving blijven gelden, met een melding bij overschrijden.
- **FR-031**: Titel en beschrijving MUST buiten het aanpassen worden afgekapt met "…". Alle cards in een rij MUST even hoog
  zijn, ook zonder beschrijving en bij video's van andere organisaties.
- **FR-032**: Bij het aanpassen MUST de hele tekst te zien zijn. Dat MUST NOT de hoogte van andere cards veranderen.
- **FR-033**: Ook van video's die de gebruiker niet mag aanpassen, MUST de volledige titel en beschrijving vanaf de card te
  lezen zijn, met muis en toetsenbord, zonder apart informatievenster.

**Card: beschikbaarheid**

- **FR-034** *(gewijzigd door spec 027: in de videobibliotheek een knop met icoon en naam; alleen bij de beheerder nog alleen het icoon)*: De card van een eigen video MUST de beschikbaarheid tonen met het icoon in de statuskleur: slot (Privé,
  #3f434a), gebouw (Selectief, #1e4570) of wereldbol (Publiek, #24533a), elk met deelteken. Het zijn dezelfde iconen als in
  de cursuseditor.
- **FR-035**: Klikken op het icoon MUST de drie keuzes tonen. Privé of Publiek kiezen MUST meteen worden bewaard, zonder
  knop "Opslaan", behalve in het geval van FR-037. De card MUST daarna meteen het nieuwe icoon tonen. Een korte melding
  onderaan het scherm, zoals in de cursuseditor, MUST zeggen of het gelukt of mislukt is. Bij mislukken MUST de oude
  beschikbaarheid zichtbaar blijven.
- **FR-036**: Selectief kiezen MUST een lijst met organisaties openen, met de al gekozen organisaties aangevinkt en de
  tekst dat de eigen organisatie toegang houdt. De keuze MUST pas gelden na bevestigen met minstens één organisatie. Is de
  video al Selectief, dan MUST de lijst zo ook te bekijken en te wijzigen zijn.
- **FR-037**: Verliest minstens één andere organisatie door de wijziging toegang, en gebruikt die de video in een
  cursus, dan MUST eerst een bevestiging volgen met het aantal van die organisaties. Anders MUST er geen bevestiging zijn
  (gewijzigd door spec 026).
- **FR-038**: Waarschuwingen over beschikbaarheid MUST hooguit twee korte zinnen zijn, zonder vaktaal, en MUST opvallen met
  een waarschuwingskleur én een icoon.
- **FR-039**: De namen Privé, Selectief en Publiek MUST overal in het CMS precies zo gebruikt worden, voor video's en voor
  cursussen: in de videobibliotheek, het venster "Video toevoegen", de cursuseditor, de cursusbibliotheek, de
  beheeromgeving met het logboek, en in alle meldingen en tooltips. "Algemeen (beschikbaar)", "Selectief beschikbaar" en
  "Alleen eigen organisatie" MUST nergens meer als naam van een keuze voorkomen, ook niet bij bestaande regels in het
  logboek. Een uitleg bij een keuze, zoals wie de video ziet, MAG blijven.

**Card: overige gegevens, verwijderen en rechten**

- **FR-040**: "Geüpload op" MUST van de card verdwijnen. Duur, grootte, 360°/plat en de eigenaar MUST blijven. Sorteren op
  uploaddatum MUST uit de videobibliotheek verdwijnen; sorteren op naam, duur en grootte MUST blijven.
  Standaard MUST de bibliotheek op Naam (A–Z) staan; een nieuwe video MUST op zijn plek in de gekozen volgorde komen.
- **FR-041**: "Verwijderen" MUST op de card van een eigen video blijven, in rood, en MUST altijd eerst een bevestiging met
  de naam van de video vragen. De gevolgen van verwijderen veranderen niet.
- **FR-042**: Het informatievenster en het bewerkscherm met de knop "Wijzigen" MUST verdwijnen. Klikken op het beeld van
  een card MUST NOT meer een venster openen.
- **FR-043**: Een video van een andere organisatie MUST NOT aan te passen of te verwijderen zijn, ook niet buiten het
  scherm om. De card MUST daar geen knoppen of velden voor tonen, en MUST NOT tonen met wie de video is gedeeld.
- **FR-044**: Zoeken, filteren, sorteren en filteren op een organisatie MUST blijven werken en MUST behouden blijven na
  aanpassen, verwijderen of uploaden.

**Toegankelijkheid**

- **FR-045**: Alles in deze feature MUST met alleen het toetsenbord te bedienen zijn, met zichtbare focus. Alleen na
  Enter in een titel is die er bewust niet, tot de volgende toets (gewijzigd door spec 026). Voor slepen
  MUST de knop in het sleepvlak het alternatief zijn.
- **FR-046**: Elk icoon zonder tekst MUST een tooltip en een toegankelijke naam hebben die de betekenis of actie noemt, bij
  een card met de naam van de video.
- **FR-047**: Na elke stap, keuze of bevestiging MUST de focus op een logische plek staan: bij een nieuwe stap in die stap,
  na sluiten op het element dat het opende, en na verwijderen op een card in de buurt. Na Enter in een titel staat de
  focus op die titel, zonder markering tot de volgende toets (gewijzigd door spec 026).
- **FR-048**: Een nieuwe stap, bewaard, mislukt en geweigerd MUST ook door een schermlezer worden gemeld, zonder elk
  procent voortgang voor te lezen.
- **FR-049**: Beschikbaarheid, fouten en voortgang MUST NOT alleen aan kleur te herkennen zijn.

### Key Entities

- **Video**: heeft een titel, beschrijving, duur, grootte, soort (360° of plat), eigenaar en beschikbaarheid. Er komen
  geen gegevens bij.
- **Beschikbaarheid**: Privé, Selectief of Publiek. Bij Selectief horen een of meer andere organisaties.
- **Organisatie**: is eigenaar van video's, of ziet ze door de beschikbaarheid.
- **Upload**: een video die wordt toegevoegd, met voortgang en een toestand: wachtend, bezig, opnieuw proberen, in
  controle, gelukt of mislukt.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In een usabilitytest met minstens 5 docenten voegt minstens 80% zonder hulp drie video's in één keer toe.
- **SC-002**: In die test zegt minstens 80% na het bekijken van de pagina juist dat meerdere video's tegelijk kunnen.
- **SC-003**: In die test kan minstens 80% na een upload zeggen of die gelukt of mislukt is, en bij mislukken waarom.
- **SC-004**: De titel van een video aanpassen kost hooguit 1 klik vóór het typen; de beschikbaarheid op Privé of Publiek
  zetten hooguit 2 klikken als niemand toegang verliest.
- **SC-005**: Het voortgangsvenster sluit in alle gevallen niet eerder dan 5 seconden nadat de laatste upload gelukt is, en
  nooit vanzelf zolang er een mislukte upload in staat.
- **SC-006**: Dezelfde 5 testbestanden (1 geldig, 4 ongeldig op verschillende manieren) geven in de videobibliotheek en de
  cursuseditor dezelfde stappen en meldingen.
- **SC-007**: Met titels van 1 tot 255 tekens en beschrijvingen van 0 tot de maximale lengte zijn alle cards in een rij
  even hoog.
- **SC-008**: Alle handelingen uit de user stories lukken met alleen het toetsenbord.
- **SC-009**: Geen enkele poging om een video van een andere organisatie aan te passen of te verwijderen slaagt.
- **SC-010**: Op geen enkel scherm en in geen enkele melding van het CMS komt een oude naam van de beschikbaarheid voor.
- **SC-011**: Alle functies die niet in deze specificatie veranderen, werken na de wijziging nog.

## Assumptions

- **Bevestiging bij beperken blijft**: "meteen aanpassen" geldt als niemand toegang verliest. Anders blijft de bestaande
  bevestiging, omdat een verkeerde klik anders ongemerkt video's bij andere organisaties weghaalt.
- **Geen losse melding meer bij een weigering**: die zou over het venster "Video toevoegen" heen komen terwijl de docent
  met de volgende video bezig is. Het voortgangsvenster toont de reden en opent zo nodig opnieuw.
- **Eén knop op de pagina**: de knop in het sleepvlak vervangt de knop "Video toevoegen" bovenaan en die in de lege
  bibliotheek. Het rondje rechtsonder blijft.
- **Privé als vast begin**: het venster begint altijd op Privé, ook als de server een andere standaardkeuze heeft.
  Die serverinstelling geldt dan alleen nog voor een upload waarbij geen keuze is meegestuurd.
- **Uploads na elkaar**: het maximumaantal gelijktijdige uploads verandert niet (standaard 1). Meerdere video's tegelijk
  toevoegen betekent dat de rest in de wachtrij staat.
- **Geen stap terug**: een gestarte upload is niet meer te wijzigen in het venster. Dat kan op de card zodra hij klaar is.
- **Uploaddatum**: is na deze wijziging voor docenten nergens meer te lezen of te gebruiken. Het CMS bewaart hem wel; in de
  beheeromgeving blijven de datum en het sorteren daarop.
- **Rechten**: "eigen" geldt per organisatie, niet per docent, zoals nu. Alle docenten van een organisatie mogen haar
  video's aanpassen.
- **Smalle schermen**: past het sleepvlak niet naast de cards, dan staat het erboven.
- **Beheeromgeving**: het videooverzicht van de beheerder houdt zijn eigen venster en werking; alleen de namen van de
  beschikbaarheid veranderen.
- Bestaande tests en handleidingen die het oude gedrag of de oude namen noemen, worden bijgewerkt.

**Afhankelijk van**: de beschikbaarheidsiconen en -kleuren van feature 020 en het uploaden in het videoblok van feature
022.

**Buiten scope**: de cursusbibliotheek, de cursuscards en het videooverzicht van de beheerder, behalve de namen van de
beschikbaarheid (FR-039); video's afspelen in de browser; groepen en tags; meerdere video's tegelijk aanpassen of
verwijderen; de limieten voor bestandstype, grootte en resolutie; de Quest-app.
