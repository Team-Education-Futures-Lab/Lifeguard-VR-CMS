# Feature Specification: Video's afspelen in het CMS, met rondkijken in 360°

**Feature Branch**: `Development` (spec-map: `specs/019-video-player-360`)

**Created**: 2026-12-14

**Status**: Draft

**Input**: User description: "Video's afspelen in het CMS, met rondkijken in 360° (spec 019). Cursusmakers
moeten een video in het CMS kunnen bekijken, zodat ze precies weten wat erin zit voordat of terwijl ze hem
in een cursus gebruiken. Nu is er alleen de thumbnail. Dit draait een eerder besluit om: specs 002
(FR-018), 003, 009 en 014 sloten afspelen in de browser uit. (1) Eén videospeler, overal hergebruikt: de
videobibliotheek (kaart en venster), de cursus-editor (blok op het canvas, paneel/venster van een
onderdeel, lijst, videokeuze, ook vóór het kiezen) en het videooverzicht van de beheerder; inventariseer
alle plekken en leg per plek vast hoe je de speler opent; overal dezelfde bediening, hetzelfde uiterlijk en
dezelfde teksten. (2) Rondkijken in 360°, zoals in VLC: slepen met de muis, pijltjestoetsen, eventueel in-
en uitzoomen, een knop terug naar vooruit kijken; een platte video in een gewone speler; afspelen/pauzeren,
tijdbalk met spoelen, tijd, geluid aan/uit en volume, volledig scherm, sluiten; muis en toetsenbord,
Nederlandse labels (NFR-03); het originele bestand, geen transcodering; Chrome, Edge en Firefox op de
desktop, geen WebXR. (3) Streamen met Range-verzoeken, niet eerst downloaden; de bytes via nginx
(X-Accel-Redirect, constitutie III), de API doet alleen de toegangscontrole; let op de CSP (media-src) en
caching. (4) Toegang precies zoals de thumbnails nu: bibliotheek (eigen, algemeen, selectief gedeeld),
editor (elke video in een onderdeel van je cursus, ook als je hem niet meer zou mogen kiezen), beheerder
(alle video's); geen toegang = 404 zonder hint; leg vast wat de speler toont als het bestand niet
beschikbaar is of het laden mislukt. (5) Venster boven de pagina, sluiten met Escape of de sluitknop, focus
terug; in de editor geen wijziging en geen invloed op ongedaan maken; een regel met naam (afgekapt, tooltip),
label 360°/Plat en herkomst met de iconen van spec 018; één speler tegelijk, sluiten stopt afspelen en
laden. Buiten scope: afspelen op de Quest, een voorbeeldversie of transcodering, de inhoud van een gedeelde
cursus alleen-lezen bekijken (behalve als daar nu al een video aan te klikken is), WebXR/VR-bril in de
browser (zal nooit gebeuren), video's knippen of bewerken. Bij het afronden het backlog-item als gebouwd
markeren en in de specs 002, 003, 009 en 014 een notitie 'Gewijzigd in spec 019' zetten."

**Bronnen**: `docs/Requirements.docx` NFR-03 (eenvoudige taal, docenten zonder technische kennis), FR-14
(videobibliotheek), FR-19 (360° en plat). Draait een besluit om in feature 002 (FR-018: "De video zelf
MUST NOT in de browser afgespeeld kunnen worden"), feature 003 (FR-011 en Assumptions: video's van anderen
alleen gegevens en thumbnail), feature 009 (Assumptions: afspelen blijft buiten scope) en feature 014
(FR-008 en Assumptions: de beheerder speelt niet af). Bouwt voort op feature 002/003 (videobibliotheek en
de toegangsregels), feature 004/005 (cursus-editor, videoblok, videokeuze), feature 011 (eigen kopie met
meegekregen video's), feature 012 (soort video: 360° of plat), feature 014 (videooverzicht van de
beheerder) en feature 018 (afgekapte namen met tooltip, herkomsticonen bij video's). `docs/backlog.md`:
"Video's afspelen in het CMS".

## Begrippen

- **Speler**: het ene venster waarin een video in het CMS afspeelt, overal hetzelfde. Het venster ligt
  boven de pagina waar de docent was.
- **Afspeelknop**: de knop met een afspeelicoon (driehoek) op de thumbnail van een video, waarmee de
  speler opent. Overal hetzelfde icoon en dezelfde tekst ("<naam> afspelen" voor een schermlezer,
  "Afspelen" als tooltip).
- **Rondkijkweergave**: de weergave van een 360°-video waarin de docent een deel van het beeld ziet, zoals
  in de VR-bril, en zelf de kijkrichting kiest. Een platte video speelt af als gewone video.
- **Vooruit kijken**: de beginrichting van de rondkijkweergave: recht naar het midden van het beeld,
  horizontaal, zonder zoom.
- **Inforegel**: de regel bovenaan de speler met de naam van de video, het label 360°/Plat en de herkomst.
- **Herkomst**: bij een video het gebouw-icoon met "Eigen" of het wereldbol-icoon met de naam van de
  organisatie (feature 018). Bij de beheerder alleen de naam van de organisatie (de beheerder heeft geen
  eigen organisatie, feature 018).
- **Toegangsplek**: de plek vanwaar de speler geopend wordt. Die bepaalt welke toegangsregel geldt:
  bibliotheek, cursus-editor of beheer.

## Waar de speler opent *(inventaris, vastgelegd voor punt 1)*

Alle plekken waar nu een video of de thumbnail van een video staat. Op elke plek met "ja" komt dezelfde
afspeelknop op de thumbnail; de rest van de plek werkt zoals nu.

| # | Plek | Wat er nu staat | Speler | Hoe je hem opent | Toegangsplek |
|---|------|-----------------|--------|------------------|--------------|
| 1 | Videobibliotheek, kaart van een video | thumbnail en naam; klik opent het venster van de video | ja | afspeelknop op de thumbnail; klikken op de rest van de kaart opent zoals nu het venster | bibliotheek |
| 2 | Videobibliotheek, venster van een video | grote thumbnail met de gegevens | ja | afspeelknop op de thumbnail; de speler ligt boven het venster, dat open blijft | bibliotheek |
| 3 | Cursus-editor, videoblok op het canvas ("Canvas" en "Canvas + paneel") | thumbnail, naam en duur | ja | kleine afspeelknop op de thumbnail van het blok; klikken op de rest van het blok selecteert of opent het zoals nu | cursus-editor |
| 4 | Cursus-editor, paneel ("Canvas + paneel") en venster van een onderdeel ("Canvas"): de gekozen video | thumbnail, naam, duur, "Wijzig" | ja | afspeelknop op de thumbnail van de gekozen video | cursus-editor |
| 5 | Cursus-editor, weergave "Lijst" | per videostap een kleine thumbnail met de naam | ja | kleine afspeelknop op de thumbnail van de rij | cursus-editor |
| 6 | Cursus-editor, videokeuze (open, vóór het kiezen) | per video thumbnail, naam, duur, herkomst, 360°/Plat; ook de video's die niet bij de soort van de cursus passen (uitgeschakeld) | ja, ook bij de uitgeschakelde | afspeelknop op de thumbnail van elke keuze; afspelen kiest de video niet | bibliotheek |
| 7 | Beheer, videooverzicht | per rij thumbnail, naam en gegevens; klik opent het venster | ja, ook bij verwijderde video's | afspeelknop op de thumbnail; klikken op de rest van de rij opent zoals nu het venster | beheer |
| 8 | Beheer, venster van een video | grote thumbnail met de gegevens | ja | afspeelknop op de thumbnail; de speler ligt boven het venster, dat open blijft | beheer |

Plekken zonder speler:

- **Kaarten en vensters in de cursusbibliotheek** (alle tabbladen, ook het venster van een gedeelde of
  overgenomen cursus): daar staat de afbeelding van de cursus, niet een gekozen video. Een andere
  organisatie mag de video's van een gedeelde cursus niet zien (feature 009, FR-018); de inhoud van een
  gedeelde cursus bekijken is een apart backlog-item. Er is daar nu geen video aan te klikken.
- **Uploadvenster**: het voorbeeldbeeld hoort bij een bestand dat nog niet geüpload is.
- **Waarschuwing over niet-gedeelde video's** (feature 009): alleen namen, geen thumbnails.
- **Weergave "Lijst", onderdelen die niet bereikbaar zijn**: alleen namen, geen thumbnails.
- **Een videostap zonder video** (of waarvan de video weggehaald is): geen thumbnail, dus geen afspeelknop.
- **Klassikale les, QR-pagina en de telefoonpagina**: daar staan geen video's.

## Clarifications

### Session 2026-12-14

- Q: Hoe opent een docent de speler op een kaart, rij of blok: alleen met een aparte afspeelknop op de
  thumbnail, of ook door op de thumbnail zelf te klikken? → A: Alleen met de afspeelknop op de
  thumbnail; een klik op de rest van een kaart, rij of blok doet wat hij nu doet (FR-001).
- Q: Moet de afbeelding van een cursus (op de kaarten en in de vensters van de cursusbibliotheek) ook een
  afspeelknop krijgen? → A: Nee, nergens in de cursusbibliotheek; de speler blijft bij losse video's
  (inventaris, FR-004).
- Q: Moet er in de 360°-speler ook een knop komen om het hele beeld in één keer plat te zien? → A: Nee;
  een 360°-video speelt altijd af met rondkijken, het hele platte beeld alleen als terugval wanneer de
  browser niet kan rondkijken (FR-014, FR-017).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Een platte video bekijken in de videobibliotheek (Priority: P1)

Een docent ziet in de videobibliotheek een video en wil weten wat erin zit. Op de thumbnail staat een
afspeelknop. Na een klik opent de speler boven de bibliotheek en begint de video direct. De docent kan
pauzeren, verder spoelen, het geluid regelen, volledig scherm kiezen en de speler weer sluiten; de
bibliotheek staat er daarna precies zo bij als ervoor.

**Why this priority**: dit is de kern van de wens: zien wat er in een video zit. De bibliotheek is de plek
waar docenten video's zoeken, en een platte video vraagt de eenvoudigste weergave. Hiermee zijn de speler,
het streamen en de toegang al compleet te testen.

**Independent Test**: upload een platte video van ongeveer 2 GB, open hem met de afspeelknop op de kaart
en in het venster, bedien alles met muis en daarna alleen met het toetsenbord, en sluit de speler.

**Acceptance Scenarios**:

1. **Given** een eigen platte video in de bibliotheek, **When** de docent op de afspeelknop op de thumbnail
   klikt, **Then** opent de speler boven de bibliotheek en begint de video binnen enkele seconden te
   spelen, met geluid.
2. **Given** dezelfde kaart, **When** de docent op de naam of de rest van de kaart klikt, **Then** opent
   het venster van de video zoals nu, en niet de speler.
3. **Given** het venster van de video is open, **When** de docent op de afspeelknop op de thumbnail klikt,
   **Then** opent de speler boven het venster; na sluiten van de speler is het venster nog open.
4. **Given** de speler speelt, **When** de docent op de tijdbalk halverwege klikt, **Then** speelt de video
   binnen enkele seconden verder vanaf dat punt, zonder dat eerst de hele video geladen wordt.
5. **Given** de speler, **When** de docent pauzeert, het geluid uitzet, het volume verandert en volledig
   scherm kiest en weer verlaat, **Then** werkt elk daarvan direct en toont de knop de juiste tekst
   ("Pauzeren"/"Afspelen", "Geluid uit"/"Geluid aan", "Volledig scherm"/"Volledig scherm sluiten").
6. **Given** de speler, **When** de docent naar de tijd kijkt, **Then** staan de huidige tijd en de totale
   duur er als "1:23 / 4:56" (met uren als "1:02:03" bij een video langer dan een uur).
7. **Given** de speler, **When** de docent op de sluitknop klikt of op Escape drukt, **Then** sluit de
   speler, stopt het geluid direct, wordt er niets meer van de video geladen, en staat de focus weer op de
   afspeelknop waarmee de speler geopend werd.
8. **Given** de bibliotheek met een zoekterm, een filter en een scrollpositie, **When** de docent de speler
   opent en sluit, **Then** staan zoekterm, filter, sortering en scrollpositie er nog precies zo.
9. **Given** de docent gebruikt geen muis, **When** de docent met Tab naar de afspeelknop gaat en op Enter
   drukt, **Then** opent de speler, staat de focus in de speler, en zijn alle knoppen met Tab bereikbaar
   en met Enter of Spatie te bedienen; de focus blijft in de speler zolang die open is.

---

### User Story 2 - Rondkijken in een 360°-video (Priority: P1)

Een docent opent een 360°-video. In plaats van het hele, vervormde beeld ziet de docent een deel ervan,
recht vooruit, zoals in de VR-bril. Door met de muis te slepen kijkt de docent rond: naar links, rechts,
omhoog en omlaag, terwijl de video doorspeelt. Met de pijltjestoetsen kan dat ook zonder muis. Met het
scrollwiel of de knoppen kan de docent in- en uitzoomen, en met "Vooruit kijken" springt de weergave terug
naar het begin.

**Why this priority**: de meeste video's in het CMS zijn 360°-video's. Zonder rondkijken ziet de docent
een vervormd beeld en weet de docent nog steeds niet goed wat de leerling in de bril ziet.

**Independent Test**: open een 360°-video met een herkenbaar punt vooruit en achter, kijk rond met muis,
toetsenbord en zoom, ga terug naar vooruit, en doe hetzelfde in volledig scherm.

**Acceptance Scenarios**:

1. **Given** een 360°-video, **When** de speler opent, **Then** ziet de docent de rondkijkweergave, recht
   vooruit (het midden van het beeld), en speelt de video.
2. **Given** de rondkijkweergave, **When** de docent de muis met ingedrukte knop naar links sleept, **Then**
   draait het beeld mee met de muis (zoals in VLC) en ziet de docent wat rechts lag; de video speelt door.
3. **Given** de rondkijkweergave, **When** de docent blijft slepen in dezelfde richting, **Then** kan de
   docent helemaal rond (360°) en weer bij het begin uitkomen; omhoog en omlaag stopt het draaien recht
   boven en recht onder, zonder dat het beeld over de kop gaat.
4. **Given** de rondkijkweergave heeft de focus, **When** de docent op ←, →, ↑ of ↓ drukt, **Then** draait
   de kijkrichting een vaste stap in die richting; ingedrukt houden draait door.
5. **Given** de rondkijkweergave, **When** de docent scrolt met het muiswiel, op "Inzoomen"/"Uitzoomen"
   klikt of op + of − drukt, **Then** zoomt het beeld in of uit, binnen vaste grenzen.
6. **Given** de docent heeft rondgekeken en gezoomd, **When** de docent op "Vooruit kijken" klikt, **Then**
   staat de weergave weer recht vooruit, zonder zoom.
7. **Given** volledig scherm, **When** de docent rondkijkt, zoomt of "Vooruit kijken" kiest, **Then** werkt
   dat net zo als in het venster.
8. **Given** een platte video, **When** de speler opent, **Then** is er geen rondkijkweergave en zijn er
   geen knoppen "Vooruit kijken", "Inzoomen" en "Uitzoomen"; de rest van de bediening is gelijk.
9. **Given** een 360°-video in een browser die de rondkijkweergave niet kan tonen, **When** de speler opent,
   **Then** speelt de video af als het hele, platte beeld, met de melding "Rondkijken werkt niet in deze
   browser. Je ziet de hele video plat."

---

### User Story 3 - Een video bekijken in de cursus-editor (Priority: P1)

Een docent werkt aan een cursus en wil zien wat er in de video van een onderdeel zit. Op de thumbnail van
het blok op het canvas, in het paneel of het venster van het onderdeel en in de lijstweergave staat een
afspeelknop. De speler opent; na sluiten is er niets aan de cursus veranderd. Dat werkt ook voor een video
die de docent zelf niet (meer) zou mogen kiezen, zoals een meegekregen video in een eigen kopie of een
video die intussen verwijderd of beperkt is.

**Why this priority**: in de editor beslist de docent welke video in welk onderdeel komt en hoe de vragen
erop aansluiten; daarvoor moet de docent de video kunnen zien zonder de editor te verlaten.

**Independent Test**: maak een cursus met een eigen video, een eigen kopie met een meegekregen video van
een andere organisatie, en een cursus met een video die daarna verwijderd is; open de speler op elke plek
in de editor (alle drie de weergaven) en controleer dat de cursus en ongedaan maken onveranderd zijn.

**Acceptance Scenarios**:

1. **Given** een videoblok op het canvas, **When** de docent op de afspeelknop op de thumbnail klikt,
   **Then** opent de speler met die video; het blok wordt niet geselecteerd en niet verplaatst.
2. **Given** een geselecteerd videoblok in "Canvas + paneel", **When** de docent in het paneel op de
   afspeelknop op de gekozen video klikt, **Then** opent de speler; na sluiten is het paneel nog open met
   hetzelfde onderdeel.
3. **Given** het venster van een onderdeel in "Canvas", **When** de docent op de afspeelknop klikt en de
   speler sluit met Escape, **Then** sluit alleen de speler; het venster van het onderdeel blijft open en
   de focus staat weer op de afspeelknop.
4. **Given** de weergave "Lijst", **When** de docent op de afspeelknop op de thumbnail van een rij klikt,
   **Then** opent de speler met die video, en niet het onderdeel.
5. **Given** een cursus zonder niet-opgeslagen wijzigingen, **When** de docent een video bekijkt en de
   speler sluit, **Then** heeft de cursus nog steeds geen niet-opgeslagen wijzigingen, is "Ongedaan maken"
   niet beschikbaar geworden als het dat niet was, en vraagt de editor bij weggaan niets extra.
6. **Given** een cursus met niet-opgeslagen wijzigingen en een geschiedenis voor ongedaan maken, **When** de
   docent een video bekijkt en sluit en daarna "Ongedaan maken" kiest, **Then** wordt de laatste wijziging
   van vóór het bekijken ongedaan gemaakt, net als zonder bekijken.
7. **Given** een eigen kopie met een meegekregen video van een andere organisatie die niet (meer) met de
   eigen organisatie gedeeld is, **When** de docent die video in de editor bekijkt, **Then** speelt hij af.
8. **Given** een onderdeel met een video die de eigenaar intussen verwijderd of beperkt heeft (zodat er nu
   een thumbnail met een waarschuwing staat), **When** de docent op de afspeelknop klikt, **Then** speelt
   de video af, zolang het bestand er nog is.
9. **Given** een 360°-video in de editor, **When** de speler opent, **Then** is het de rondkijkweergave
   van User Story 2.

---

### User Story 4 - Een video bekijken voordat je hem kiest (Priority: P2)

Een docent kiest een video voor een onderdeel en twijfelt tussen twee video's. In de videokeuze staat op
elke thumbnail een afspeelknop. De docent bekijkt de video's, sluit de speler en kiest daarna de juiste.
Afspelen kiest niets.

**Why this priority**: dit voorkomt een verkeerde keuze, maar de docent kan de video ook in de
bibliotheek bekijken of na het kiezen in het paneel (User Story 3).

**Independent Test**: open de videokeuze, zoek een video, speel twee video's af (ook een die niet bij de
soort van de cursus past) en controleer dat er niets gekozen is en de keuze nog net zo open staat.

**Acceptance Scenarios**:

1. **Given** de videokeuze is open, **When** de docent op de afspeelknop op de thumbnail van een video
   klikt, **Then** opent de speler, en is die video niet gekozen.
2. **Given** de docent heeft gezocht en gescrold in de videokeuze, **When** de docent de speler sluit,
   **Then** staat de videokeuze nog open met dezelfde zoekterm en scrollpositie, en staat de focus op de
   afspeelknop.
3. **Given** een video die niet bij de soort van de cursus past (uitgeschakeld in de keuze), **When** de
   docent op de afspeelknop klikt, **Then** speelt hij af; kiezen blijft onmogelijk, zoals nu.
4. **Given** de docent bekijkt een video in de keuze, **When** de docent daarna op de keuze zelf klikt,
   **Then** wordt de video gekozen zoals nu.

---

### User Story 5 - De beheerder bekijkt een video (Priority: P2)

De beheerder (feature 014) ziet in het videooverzicht alle video's van alle organisaties, ook verwijderde.
Op elke thumbnail staat dezelfde afspeelknop, en in het venster van een video ook. De beheerder kan zo
controleren wat er in een video zit, bijvoorbeeld na een melding.

**Why this priority**: de beheerder heeft dit minder vaak nodig dan docenten, en het venster met gegevens
werkt al.

**Independent Test**: log in als beheerder, speel een video van een organisatie af, een verwijderde video
en een video van een verwijderde organisatie, vanuit het overzicht en vanuit het venster.

**Acceptance Scenarios**:

1. **Given** het videooverzicht van de beheerder, **When** de beheerder op de afspeelknop op een thumbnail
   klikt, **Then** opent dezelfde speler als bij docenten; de inforegel toont de naam van de organisatie
   zonder herkomsticoon.
2. **Given** een video met het label "Verwijderd" (nog op de server), **When** de beheerder op de
   afspeelknop klikt, **Then** speelt de video af.
3. **Given** het venster van een video, **When** de beheerder de speler opent en sluit, **Then** is het
   venster nog open, en staat het overzicht er na sluiten van het venster nog precies zo bij als ervoor
   (zoals feature 014, FR-007).

---

### User Story 6 - Geen toegang, geen video (Priority: P1)

Een video is alleen te bekijken voor wie hem nu ook als thumbnail mag zien, vanaf dezelfde plek. Wie geen
toegang heeft, krijgt niets, ook niet als het adres van het bestand bekend is, en kan niet zien of de
video bestaat.

**Why this priority**: video's van een organisatie die niet gedeeld zijn, mogen nooit bij een andere
organisatie terechtkomen. Dit hoort bij elke andere user story en moet vanaf het begin kloppen.

**Independent Test**: neem het adres van een video die de speler afspeelt en probeer het als uitgelogde
gebruiker, als een andere organisatie, met een niet-bestaande video en vanuit een cursus waar de video niet
in zit; vergelijk de antwoorden.

**Acceptance Scenarios**:

1. **Given** een video van organisatie A die alleen voor A beschikbaar is, **When** organisatie B het adres
   van het videobestand opvraagt (uit de bibliotheek of via een cursus van B waar de video niet in zit),
   **Then** krijgt B geen bestand en hetzelfde antwoord als bij een video die niet bestaat.
2. **Given** een uitgelogde gebruiker, **When** het adres van een videobestand geopend wordt, **Then** komt
   er geen bestand.
3. **Given** een video die A selectief met B deelt, **When** B hem in de bibliotheek afspeelt, **Then** werkt
   dat; **When** A het delen met B intrekt en B hem daarna opnieuw probeert af te spelen in de bibliotheek,
   **Then** komt er geen bestand.
4. **Given** een eigen cursus van B met in een onderdeel de video van A uit scenario 3, **When** B hem in de
   editor afspeelt, ook nadat A het delen heeft ingetrokken, **Then** speelt hij af (dezelfde regel als de
   thumbnail in de editor nu).
5. **Given** het adres van een videobestand van de beheerder, **When** een docent dat adres opvraagt, **Then**
   komt er geen bestand; andersom geeft een adres uit de bibliotheek of de editor een beheerder zonder
   organisatiesessie ook geen bestand.
6. **Given** het rechtstreekse adres van het bestand op de server (zonder toegangscontrole), **When** iemand
   het opvraagt, **Then** komt er geen bestand (zoals nu bij thumbnails).

---

### Edge Cases

- **Bestand niet (meer) beschikbaar**: de toegang is weg of het bestand bestaat niet (meer). De speler toont
  in het beeld "Deze video is niet (meer) beschikbaar." met alleen de sluitknop werkend; er is geen hint of
  de video bestaat.
- **Laden mislukt** (geen verbinding, server tijdelijk weg, laden stokt): de speler toont "De video kon niet
  worden geladen. Controleer je verbinding en probeer het opnieuw." met een knop "Opnieuw", die verder gaat
  vanaf het punt waar de video was.
- **Browser kan het bestand niet afspelen**: de speler toont "Deze video kan in deze browser niet worden
  afgespeeld." (uploads zijn H.264, feature 002, dus dit hoort niet voor te komen in Chrome, Edge of
  Firefox).
- **Langzame verbinding**: tijdens het laden en na het spoelen toont de speler een laadindicator met de
  tekst "Laden…" voor een schermlezer; de bediening blijft werken.
- **Sessie verlopen tijdens het kijken**: wat al geladen is, mag nog spelen; zodra er nieuw beeld nodig is,
  geeft de speler de melding "Laden mislukt" van hierboven. Bij de volgende actie in het CMS geldt het
  verlopen van de sessie zoals nu (opnieuw inloggen).
- **Video verwijderd of beperkt terwijl de speler open is**: hetzelfde als een verlopen sessie: wat al
  geladen is, mag nog spelen; daarna volgt de melding "niet (meer) beschikbaar" of "laden mislukt".
- **Escape in volledig scherm**: de eerste Escape verlaat volledig scherm (zoals elke browser doet), de
  tweede sluit de speler.
- **Escape met de speler boven een ander venster** (venster van een video, venster van een onderdeel):
  Escape sluit alleen de speler.
- **Twee keer snel op een afspeelknop klikken**: er opent één speler.
- **Een tweede video openen terwijl de speler open is**: kan niet, de speler ligt boven alles; eerst
  sluiten. Er speelt nooit meer dan één video tegelijk.
- **Verkeerd ingestelde soort** (een platte video gemarkeerd als 360° of andersom): de speler volgt de
  soort die bij de video staat; het vreemde beeld laat de docent zien dat de soort niet klopt.
- **360°-video die niet precies 2:1 is**: speelt af in de rondkijkweergave alsof hij 2:1 is.
- **Video zonder geluid**: de geluidsknoppen staan er gewoon; ze doen niets zichtbaars.
- **Heel lange video** (meer dan een uur): tijd als "1:02:03 / 2:15:00"; spoelen werkt overal in de video.
- **Lange naam**: de naam in de inforegel wordt afgekapt met "…", met de volledige naam als tooltip en voor
  een schermlezer (zoals feature 018); de speler wordt er niet breder van.
- **Video van een verwijderde organisatie** (beheerder): de inforegel toont de naam van de organisatie
  zoals in het overzicht nu.
- **Klein venster** (smaller dan 1024 pixels breed): de speler past in het venster en blijft bruikbaar; een
  mooie indeling is alleen vanaf 1024 pixels vereist.
- **Video die nog niet klaar is** (als het CMS die toont): zonder thumbnail en bestand staat er geen
  afspeelknop.
- **Andere video in hetzelfde onderdeel kiezen**: daarna speelt de afspeelknop de nieuwe video af, nooit de
  oude (ook niet uit de cache van de browser).
- **Sluiten tijdens het laden**: het laden stopt direct; er komt geen geluid meer na het sluiten.
- **Browser weigert automatisch afspelen**: de speler staat stil op "Afspelen", zonder foutmelding; een
  klik op "Afspelen" start de video (FR-005).

## Requirements *(mandatory)*

### Functional Requirements

**Eén speler, overal (punt 1)**

- **FR-001**: Op elke plek met "ja" in "Waar de speler opent" MUST op de thumbnail van een video een
  afspeelknop staan die de speler met die video opent; alleen die knop opent de speler. Wat er nu gebeurt bij een klik op de rest van die
  plek (venster openen, blok selecteren, onderdeel openen, video kiezen) MUST blijven zoals het is.
- **FR-002**: Op alle plekken MUST het dezelfde speler zijn, met dezelfde bediening, hetzelfde uiterlijk,
  dezelfde teksten en dezelfde meldingen; alleen de toegangsregel (FR-020 t/m FR-023) en de herkomst in de
  inforegel (FR-018) MOGEN per toegangsplek verschillen.
- **FR-003**: De afspeelknop MUST overal hetzelfde icoon hebben, met "Afspelen" als tooltip en "<naam van
  de video> afspelen" voor een schermlezer; hij MUST met het toetsenbord bereikbaar en te bedienen zijn.
  Op kleine thumbnails (blok, lijst, videokeuze) MAG de knop kleiner zijn, het icoon niet anders.
- **FR-004**: De plekken zonder speler (zie de inventaris) MUST NOT een afspeelknop krijgen; dat geldt ook
  voor de afbeelding van elke cursus in de cursusbibliotheek, eigen, overgenomen of gedeeld.

**Het venster van de speler (punt 5)**

- **FR-005**: De speler MUST openen in een venster boven de huidige pagina en boven een venster dat al open
  is, en de video MUST direct beginnen te spelen, met geluid, vanaf het begin. Weigert de browser dat
  automatische afspelen toch, dan MUST de speler stil op "Afspelen" staan, zonder foutmelding.
- **FR-006**: De speler MUST sluiten met de sluitknop ("Sluiten") en met Escape (in volledig scherm eerst
  volledig scherm verlaten). Bij sluiten MUST het geluid direct stoppen en het laden van de video stoppen.
- **FR-007**: Na sluiten MUST de focus terug staan op de afspeelknop waarmee de speler geopend werd, en MUST
  de pagina en een venster eronder (zoekterm, filters, sortering, scrollpositie, open videokeuze, open
  paneel of venster van een onderdeel) er precies zo bij staan als ervoor.
- **FR-008**: Zolang de speler open is, MUST de focus in de speler blijven, en MUST er geen tweede speler
  geopend kunnen worden. Er speelt nooit meer dan één video tegelijk.
- **FR-009**: In de cursus-editor MUST het openen, gebruiken en sluiten van de speler niets aan de cursus
  veranderen: geen wijziging, geen nieuwe stap in ongedaan maken of opnieuw, geen verandering in "niet
  opgeslagen", geen andere selectie en geen verplaatst blok.

**Bediening (punt 2)**

- **FR-010**: De speler MUST deze bediening hebben, elk met een Nederlandse tooltip en schermlezertekst:
  afspelen/pauzeren ("Afspelen"/"Pauzeren"), een tijdbalk waarmee je naar elk punt kunt spoelen ("Tijd in
  de video"), de huidige tijd en de totale duur, geluid aan/uit ("Geluid uit"/"Geluid aan"), volume
  ("Volume"), volledig scherm ("Volledig scherm"/"Volledig scherm sluiten") en sluiten ("Sluiten").
- **FR-011**: De tijd MUST staan als "m:ss / m:ss", en bij een video van een uur of langer als "u:mm:ss /
  u:mm:ss".
- **FR-012**: Alles MUST met het toetsenbord te bedienen zijn: Tab langs alle knoppen; Enter of Spatie op
  een knop; op de tijdbalk ← en → 5 seconden terug of vooruit; op de volumeregelaar ← en → zachter of
  harder; Spatie op het beeld afspelen/pauzeren. Elk onderdeel MUST een zichtbare focus hebben.
- **FR-013**: Een klik op het beeld van een platte video MUST afspelen of pauzeren. In de rondkijkweergave
  MUST een klik zonder slepen ook afspelen of pauzeren, en slepen MUST NOT afspelen of pauzeren.

**Rondkijken in 360° (punt 2)**

- **FR-014**: Een video met soort 360° MUST afspelen in de rondkijkweergave, beginnend bij vooruit kijken,
  zonder knop om naar het hele platte beeld te wisselen (dat beeld alleen als terugval, FR-017);
  een video met soort plat MUST afspelen als gewone video, in de juiste verhouding, zonder vervorming en
  zonder knoppen voor rondkijken.
- **FR-015**: In de rondkijkweergave MUST de docent rondkijken door te slepen met de muis, waarbij het beeld
  meebeweegt met de muis (zoals in VLC): horizontaal onbeperkt rond, verticaal tot recht boven en recht
  onder, nooit over de kop. Met de focus op het beeld MUST ← en → horizontaal en ↑ en ↓ verticaal draaien,
  met een vaste stap per toetsdruk en doorlopend bij ingedrukt houden.
- **FR-016**: In de rondkijkweergave MUST de docent in- en uitzoomen met het muiswiel, met de knoppen
  "Inzoomen" en "Uitzoomen" en met + en −, binnen vaste grenzen; de knop "Vooruit kijken" MUST de
  kijkrichting en de zoom terugzetten naar het begin.
- **FR-017**: Kan de browser de rondkijkweergave niet tonen, dan MUST een 360°-video als het hele platte
  beeld afspelen, met de melding "Rondkijken werkt niet in deze browser. Je ziet de hele video plat."; de
  overige bediening MUST blijven werken.

**Inforegel (punt 5)**

- **FR-018**: Bovenaan de speler MUST de inforegel staan met de naam van de video (afgekapt met "…" als hij
  te lang is, met de volledige naam als tooltip en voor een schermlezer, zoals feature 018), het label
  "360°" of "Plat" (zoals feature 012) en de herkomst: gebouw-icoon met "Eigen" of wereldbol-icoon met de
  naam van de organisatie (zoals feature 018); bij de beheerder de naam van de organisatie zonder icoon.
  Een klik op de herkomst in de speler MUST niets filteren.

**Streamen (punt 3)**

- **FR-019**: De video MUST gestreamd worden: afspelen MUST kunnen beginnen voordat het bestand helemaal
  geladen is, spoelen naar een punt dat nog niet geladen is MUST direct vanaf dat punt laden, en de speler
  MUST niet meer laden dan nodig is om vlot af te spelen. Het originele bestand wordt afgespeeld; er komt
  geen andere versie of kwaliteit.

**Toegang (punt 4)**

- **FR-020**: Vanuit de bibliotheek en de videokeuze MUST een organisatie precies die video's kunnen
  afspelen waarvan ze nu de thumbnail in de bibliotheek mag zien: eigen video's, algemeen beschikbare
  video's en video's die selectief met haar gedeeld zijn, niet verwijderd.
- **FR-021**: Vanuit de cursus-editor MUST een organisatie de video van een onderdeel van haar eigen cursus
  (ook een eigen kopie) kunnen afspelen volgens dezelfde regel als de thumbnail van dat onderdeel nu, ook
  als ze die video niet (meer) zou mogen kiezen: een meegekregen video (feature 011), of een video die
  intussen beperkt of zacht verwijderd is.
- **FR-022**: Vanuit het beheer MUST de beheerder elke video kunnen afspelen die in het videooverzicht van
  de beheerder staat, ook zacht verwijderde video's en video's van een verwijderde organisatie.
- **FR-023**: Zonder toegang volgens FR-020 t/m FR-022 (uitgelogd, een andere organisatie, een cursus waar
  de video niet in zit, een docent op het adres van de beheerder of andersom, een video die niet bestaat)
  MUST er geen bestand komen, met precies hetzelfde antwoord als voor een video die niet bestaat, zodat
  niet te zien is of de video bestaat.
- **FR-024**: Het videobestand MUST, net als de thumbnails nu, alleen via de toegangscontrole bereikbaar
  zijn; het bestand rechtstreeks opvragen MUST NOT werken (constitutie III).
- **FR-025**: Een andere video MUST altijd een ander adres hebben, zodat de speler nooit een eerder
  bekeken video toont (ook niet na het kiezen van een andere video in een onderdeel); een opgeslagen kopie
  in de browser MUST NOT gedeeld worden met andere gebruikers.

**Meldingen**

- **FR-026**: Als het bestand niet (meer) beschikbaar is, MUST de speler in het beeld "Deze video is niet
  (meer) beschikbaar." tonen; als het laden mislukt, "De video kon niet worden geladen. Controleer je
  verbinding en probeer het opnieuw." met een knop "Opnieuw"; als de browser het bestand niet kan afspelen,
  "Deze video kan in deze browser niet worden afgespeeld."; tijdens het laden een laadindicator. Een
  melding MUST ook voor een schermlezer te horen zijn, en de sluitknop MUST altijd blijven werken.

**Afronden**

- **FR-027**: Bij het afronden van deze feature MUST het item "Video's afspelen in het CMS" in
  `docs/backlog.md` als gebouwd gemarkeerd worden met een verwijzing naar spec 019, en MUST in de specs
  van feature 002, 003, 009 en 014 bij elke regel die afspelen in de browser uitsloot (onder meer 002
  FR-018, 003 FR-011 en 014 FR-008, en de regels daarover in hun Assumptions of buiten scope) de notitie
  "Gewijzigd in spec 019" komen. De rest van die specs blijft ongewijzigd.

### Key Entities

Deze feature verandert niets aan het datamodel. Ze gebruikt wat er al is:

- **Video**: naam, soort (360° of plat), eigenaar (organisatie), beschikbaarheid (alleen eigen, algemeen of
  selectief met gekozen organisaties), verwijderd of niet, en het bestand op de server.
- **Onderdeel van een cursus**: de video die erin staat; dat bepaalt de toegang vanuit de editor.
- **Organisatie en beheerder**: wie de video opvraagt, en vanaf welke toegangsplek.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Bij een video van 2 GB op een verbinding van minstens 50 Mbit/s begint het beeld binnen 3 seconden na
  de klik op de afspeelknop, en speelt de video binnen 3 seconden verder na spoelen naar een willekeurig
  punt, in 9 van de 10 pogingen.
- **SC-002**: Wordt een video van 2 GB na 10 seconden kijken gesloten, dan is minder dan 10% van het
  bestand opgehaald, en wordt er na het sluiten niets meer opgehaald.
- **SC-003**: Op alle 8 plekken uit de inventaris opent de speler met dezelfde bediening en woord voor woord
  dezelfde teksten; op de plekken zonder speler staat geen afspeelknop.
- **SC-004**: Voor 100% van de combinaties in de toegangstest (uitgelogd, andere organisatie, geen toegang
  via bibliotheek, cursus of beheer, niet-bestaande video, rechtstreeks adres) komt er geen bestand, en is
  het antwoord niet te onderscheiden van dat voor een niet-bestaande video.
- **SC-005**: Een docent kan alleen met het toetsenbord een video openen, pauzeren, spoelen, het geluid
  uitzetten, in een 360°-video rondkijken en terug naar vooruit gaan, en de speler sluiten, met de focus
  daarna terug op de afspeelknop.
- **SC-006**: Na het bekijken van video's op elke plek in de editor is de cursus woord voor woord gelijk aan
  ervoor, en zijn "niet opgeslagen" en de geschiedenis van ongedaan maken onveranderd.
- **SC-007**: In een korte test kijken 9 van de 10 docenten zonder technische kennis zonder uitleg rond in
  een 360°-video en vinden ze de knop terug naar vooruit kijken.
- **SC-008**: Alle acceptatiescenario's slagen in de actuele versies van Chrome, Edge en Firefox op een
  desktopcomputer.

## Assumptions

- **Afspeelknop naast het bestaande klikgedrag** (bevestigd, zie Clarifications): zo verandert er niets
  aan wat docenten gewend zijn en is afspelen nooit per ongeluk kiezen of selecteren.
- **Geen speler bij de afbeelding van een cursus** (bevestigd, zie Clarifications): de afbeelding op een kaart of in een venster van de
  cursusbibliotheek is de afbeelding van de cursus, geen gekozen video, en een andere organisatie mag de
  video's van een gedeelde cursus niet zien (feature 009, FR-018). "De inhoud van een gedeelde cursus
  alleen-lezen bekijken" blijft een apart backlog-item.
- **Vooruit kijken**: het midden van het 360°-beeld, horizontaal, zonder zoom, net zoals waar de leerling
  in de VR-bril begint te kijken.
- **Kijkrichting en zoom** worden niet onthouden: elke keer dat de speler opent, begint hij vooruit,
  zonder zoom, bij 0:00. Volume en geluid aan/uit MOGEN binnen dezelfde browsersessie onthouden worden.
- **Stapgrootte en grenzen** (vastgelegd in het plan, research R5): het beeld begint met een beeldhoek van
  75°; inzoomen kan tot 30°, uitzoomen tot 100°; elke pijltjestoets, stap van het muiswiel en druk op + of
  − draait of zoomt 10°.
- **Geluid**: de video begint met geluid, omdat de docent zelf op afspelen klikte. Ruimtelijk geluid (zoals
  in de bril) hoort er niet bij.
- **Toegangsregels**: elke toegangsplek gebruikt precies de regel van de bestaande thumbnail op die plek
  (bibliotheek, onderdeel van een eigen cursus, beheer). De videokeuze gebruikt de regel van de
  bibliotheek, omdat daar alleen video's staan die de organisatie mag kiezen.
- **Levering van het bestand**: zoals de thumbnails en de downloads voor de Quest nu: de server controleert
  alleen de toegang, de webserver levert het bestand in stukken (constitutie III). De beveiligingsregels
  van de webserver (welke bronnen een pagina mag afspelen) moeten dit toestaan; het plan regelt dat voor
  zowel de ontwikkel- als de productie-instellingen.
- **Geen wijziging aan het datamodel en de Quest-API**: de soort (360° of plat) staat al bij elke video.
- **Desktop**: Chrome, Edge en Firefox in een actuele versie, met muis en toetsenbord. Telefoons, tablets,
  aanraakbediening en Safari zijn niet vereist; het mag er werken.
- **Teksten**: de teksten in deze spec zijn de eerste versie; korter verwoorden kan in de ronde "Teksten
  nalopen in het CMS".
- **Buiten scope**: afspelen op de Quest (dat doet de Quest-app al), een voorbeeldversie in lagere
  kwaliteit of transcodering, de inhoud van een gedeelde cursus alleen-lezen bekijken, WebXR of een
  VR-bril in de browser (dat komt er niet), video's knippen of bewerken, ondertitels en afspeelsnelheid.

## Bekende beperking *(na de bouw, 2026-12-14)*

Zware 360°-bronnen (gemeten: 5760×2880, 86 Mbit/s, H.264 Constrained Baseline) bufferen en haperen in de
speler, ook lokaal; platte en lichtere 360°-video's spelen goed. Waarschijnlijk decodeert de browser zo'n
beeld in software. SC-001/SC-002 en T059/T060 zijn daarom nog niet afgerond; zie `docs/backlog.md`
("Onderzoek: hoge-resolutie 360°-video's afspelen in de browser").
