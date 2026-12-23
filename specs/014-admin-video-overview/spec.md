# Feature Specification: Videobeheer door de beheerder

**Feature Branch**: `Development` (spec-map: `specs/014-admin-video-overview`)

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "De beheerder moet kunnen zien welke videos er op de VPS staan, ook moet
hij kunnen zien of de videos gebruikt worden in cursussen, en zo ja hoeveel. Er moet een optie komen
om de videos ook aan te passen en te verwijderen, hetzelfde als een org zelf kan. met precies
dezelfde regels als voor een org. dus eigenlijk de beheerder moet een videooverzicht hebben van elke
video op de vps, en er alles mee kunnen doen, wat organisaties alleen met eigen videos kunnen, doen,
Behalve miss de beschikbaarheid? verder zou het ook mooi zijn als je de storage space van de vps kan
zien maar idk ofdat mogelijk is"

**Bronnen**: `docs/Requirements.docx` FR-13 en FR-14 (videobibliotheek, beschikbaarheid), NFR-03
(eenvoudige taal); ERD `docs/Diagrams.simp`, entiteiten `Video`, `VideoAccess`, `CourseStep`,
`Organisation`. Bouwt voort op spec 001 (beheeromgeving, logboek van de beheerder), spec 002
(videobibliotheek, zacht verwijderen, controle op vrije schijfruimte FR-004a), spec 003
(beschikbaarheid, beschrijving, wijzigen door de eigenaar) en spec 012 (platte video's).

**Afwijking van eerdere specs**: spec 003 FR-027 en de aannames van spec 002 en 003 zeggen dat de
beheerder geen enkele videofunctie heeft. Deze feature vervangt die regel: de beheerder krijgt een
videooverzicht met de functies uit deze spec.

## Clarifications

### Session 2026-12-04

- Q: Moeten zacht verwijderde video's waarvan het bestand nog op de server staat ook te zien zijn?
  → A: Ja, via een filter "Verwijderd, nog op de server", alleen-lezen, met uitleg dat ze nog op de
  server staan omdat cursussen ze gebruiken, en met de lijst van die cursussen (FR-020 – FR-023).
- Q: Mag de beheerder de beschikbaarheid alleen zien of ook wijzigen? → A: Ook wijzigen, met
  dezelfde regels en bevestiging als de eigenaar (FR-009a). Dit moet nog met de stakeholder
  besproken worden (`docs/backlog.md`, "Beschikbaarheid wijzigen door de beheerder bespreken").

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Alle video's op de server zien (Priority: P1)

De beheerder opent in de beheeromgeving het videooverzicht en ziet alle video's van alle
organisaties in één lijst, met per video de thumbnail, naam, soort (360° of plat), eigenaar, duur,
grootte, uploaddatum, beschikbaarheid en in hoeveel cursussen de video wordt gebruikt. Zo weet de
beheerder wat er op de server staat en welke video's niet (meer) gebruikt worden.

**Why this priority**: dit is de kern van de wens en de basis voor alle andere stories; zonder
overzicht kan de beheerder niets wijzigen of opruimen.

**Independent Test**: log in als beheerder, open het videooverzicht en vergelijk de lijst met de
video's die de organisaties in hun eigen bibliotheek zien; elke niet-verwijderde video staat er
precies één keer in, met het juiste aantal cursussen.

**Acceptance Scenarios**:

1. **Given** drie organisaties met samen 12 niet-verwijderde video's, **When** de beheerder het
   videooverzicht opent, **Then** staan alle 12 video's in één lijst, nieuwste eerst, elk met de
   naam van de eigenaar.
2. **Given** een video die in 2 cursussen van de eigenaar en 1 cursus van een andere organisatie
   zit, **When** de beheerder het overzicht bekijkt, **Then** staat bij die video "In 3 cursussen".
3. **Given** een video die in geen enkele cursus zit, **When** de beheerder het overzicht bekijkt,
   **Then** staat bij die video "Niet in gebruik".
4. **Given** een video in het overzicht, **When** de beheerder erop klikt, **Then** opent een
   venster met alle gegevens van de video en een lijst van de cursussen die hem gebruiken, met per
   cursus de naam en de organisatie.
5. **Given** het overzicht, **When** de beheerder zoekt, sorteert of filtert (op eigenaar, soort
   video of "Niet in gebruik"), **Then** toont de lijst direct alleen de passende video's.
6. **Given** een ingelogde organisatie, **When** zij het videooverzicht van de beheerder probeert
   te openen, **Then** wordt dat geweigerd.
7. **Given** een video die door de eigenaar is verwijderd maar nog in een cursus zit, **When** de
   beheerder het filter "Verwijderd, nog op de server" kiest, **Then** staat die video in de lijst
   met het label "Verwijderd" en de verwijderdatum, en toont het venster de uitleg waarom hij nog op
   de server staat en welke cursussen hem gebruiken; er zijn geen knoppen om te wijzigen of te
   verwijderen.

---

### User Story 2 - Een video wijzigen of verwijderen (Priority: P2)

Vanuit het videovenster kan de beheerder bij elke video de naam, de beschrijving en de
beschikbaarheid wijzigen en de video verwijderen, met precies dezelfde regels, controles en bevestigingen als de eigenaar heeft.
Zo kan de beheerder een foute naam verbeteren of een ongewenste video weghalen zonder de
organisatie te hoeven vragen.

**Why this priority**: na het overzicht is dit de belangrijkste actie; verwijderen is nodig om
ongewenste video's weg te halen, en wijzigen om fouten te herstellen.

**Independent Test**: wijzig als beheerder de naam van een video van organisatie A en verwijder
een andere video; log in als A en controleer dat de nieuwe naam zichtbaar is en de verwijderde
video weg is, en dat cursussen zich gedragen zoals bij verwijderen door de eigenaar.

**Acceptance Scenarios**:

1. **Given** een video van organisatie A, **When** de beheerder de naam wijzigt en opslaat,
   **Then** ziet A (en elke organisatie die de video mag zien) de nieuwe naam bij het volgende
   laden.
2. **Given** het videovenster, **When** de beheerder een lege naam, een naam langer dan 255 tekens
   of een beschrijving langer dan 1000 tekens probeert op te slaan, **Then** wordt dat geweigerd
   met dezelfde melding als bij de eigenaar.
3. **Given** een video die in 3 cursussen zit, **When** de beheerder op "Verwijderen" klikt,
   **Then** vraagt het systeem om bevestiging met de naam van de video en de melding dat hij in
   3 cursussen wordt gebruikt.
4. **Given** de beheerder bevestigt het verwijderen, **When** het overzicht opnieuw laadt,
   **Then** is de video weg uit het overzicht en uit de bibliotheek van elke organisatie, en
   gedragen cursussen die hem gebruiken zich precies zoals na verwijderen door de eigenaar.
5. **Given** de beheerder wijzigt of verwijdert een video, **When** de beheerder het logboek
   opent, **Then** staat de actie erin met de naam van de video en de eigenaar.
6. **Given** een algemeen beschikbare video, **When** de beheerder de beschikbaarheid op "Alleen
   eigen organisatie" zet, **Then** vraagt het systeem om bevestiging met het aantal organisaties
   dat de video daarna niet meer kan zien, net als bij de eigenaar, en na "Wijzigen" verdwijnt de
   video uit hun bibliotheek.

---

### User Story 3 - Opslagruimte van de server zien (Priority: P3)

Bovenaan het videooverzicht ziet de beheerder hoeveel opslagruimte er op de server is: totaal,
gebruikt, vrij, hoeveel daarvan door video's wordt ingenomen, en vanaf welk punt nieuwe uploads
geweigerd worden. Zo ziet de beheerder op tijd dat de schijf vol raakt.

**Why this priority**: handig, maar niet nodig om video's te beheren; de server weigert uploads al
zelf als de ruimte opraakt (spec 002, FR-004a).

**Independent Test**: open het videooverzicht en vergelijk de getoonde ruimte met de werkelijke
vrije ruimte op de server; upload een video en controleer dat "vrij" na herladen kleiner is.

**Acceptance Scenarios**:

1. **Given** het videooverzicht, **When** het laadt, **Then** toont het de totale, gebruikte en
   vrije ruimte van de opslag waar de video's staan (in GB, één decimaal) en een balk die laat zien
   hoe vol de schijf is.
2. **Given** er is minder dan 20 GB plus 10 GB vrij (de grens waaronder uploads van de grootst
   toegestane video worden geweigerd), **When** het overzicht laadt, **Then** toont het een
   duidelijke waarschuwing dat organisaties binnenkort geen grote video's meer kunnen uploaden.
3. **Given** de opslagruimte kan niet worden gelezen, **When** het overzicht laadt, **Then** toont
   het "Opslagruimte kon niet worden gelezen" en werkt de rest van het overzicht gewoon.

---

### Edge Cases

- **Video van een verwijderde organisatie**: staat in het overzicht met de naam van de organisatie
  en het label "Organisatie verwijderd"; de beheerder kan hem wijzigen en verwijderen zoals elke
  andere video. Hij wordt meegeteld in de opslagruimte. De beschikbaarheid wijzigen kan ook, maar
  heeft voorlopig geen effect: video's van een verwijderde organisatie zijn voor geen enkele
  organisatie zichtbaar (spec 003, FR-010). Het venster toont daarom bij zo'n video onder de
  beschikbaarheid: "Deze organisatie is verwijderd. Geen enkele organisatie ziet deze video."
- **Zacht verwijderde video's**: staan standaard niet in het overzicht. Met het filter "Verwijderd,
  nog op de server" ziet de beheerder de verwijderde video's waarvan het bestand nog op de server
  staat, alleen-lezen (FR-020 – FR-023). Herstellen valt buiten deze feature.
- **Verwijderde video die alleen nog in een verwijderde cursus of oude versie zit**: staat in het
  filter "Verwijderd, nog op de server", want het bestand blijft bewaard (spec 002, FR-020a); de
  cursuslijst noemt die cursus met het label "Cursus verwijderd" of "Alleen in een oude versie".
- **Verwijderde video waarvan de bestanden al zijn opgeruimd**: staat nergens in het overzicht;
  hij neemt geen ruimte meer in.
- **Beschikbaarheid**: de beheerder kan de beschikbaarheid wijzigen met dezelfde keuzes, regels en
  bevestiging als de eigenaar (FR-009a). Of dat zo blijft, moet nog met de stakeholder besproken
  worden (zie Clarifications).
- **"Selectief beschikbaar" door de beheerder**: de keuzelijst toont alle actieve organisaties
  behalve de eigenaar, net als bij de eigenaar.
- **Telling "in gebruik"**: een cursus telt één keer, ook als de video in meerdere onderdelen of in
  zowel het concept als de live versie zit. Verwijderde cursussen, ingetrokken versies en oude
  versies uit de geschiedenis die geen organisatie meer gebruikt, tellen niet mee.
- **Overgenomen oudere versie**: heeft een andere organisatie een oudere gepubliceerde versie
  overgenomen (spec 010) en zit de video alleen daarin, dan telt de cursus wel mee: die organisatie
  gebruikt de video nog op haar Quests.
- **Cursus van een andere organisatie**: telt mee (een video kan via beschikbaarheid, delen of
  overnemen in cursussen van andere organisaties zitten, specs 003, 009–011).
- **Eigenaar en beheerder tegelijk**: de eigenaar wijzigt een video terwijl de beheerder het venster
  open heeft. De laatste opslag wint, zoals tussen twee docenten van dezelfde organisatie; het
  overzicht wordt niet op de achtergrond ververst (geen polling, spec 001).
- **Video al verwijderd door de eigenaar**: de beheerder probeert hem te wijzigen of te verwijderen
  vanuit een verouderde lijst; het systeem meldt "Deze video is niet meer beschikbaar." en laadt het
  overzicht opnieuw, zoals bij de eigenaar.
- **Veel video's**: het overzicht toont alle video's in één lijst, zonder pagina's, zoals de
  bibliotheek van een organisatie (spec 003, FR-025a).
- **Uploads die nog lopen**: staan niet in het overzicht (een video bestaat pas na een geslaagde
  upload, spec 002 FR-016); de ruimte die ze innemen telt wel mee in "gebruikt".

## Requirements *(mandatory)*

### Functional Requirements

**Overzicht**

- **FR-001**: De beheeromgeving MUST een pagina "Video's" krijgen, naast de bestaande pagina's
  voor organisaties en het logboek, die alleen voor de ingelogde beheerder bereikbaar is.
- **FR-002**: Het overzicht MUST alle niet-verwijderde video's van alle organisaties tonen, ook
  van verwijderde organisaties, in één lijst zonder pagina's, standaard nieuwste eerst.
- **FR-003**: Per video MUST het overzicht tonen: thumbnail, naam, soort (360° of plat),
  eigenaar, duur (uu:mm:ss), grootte (MB of GB, één decimaal), uploaddatum, beschikbaarheid en
  het aantal cursussen dat de video gebruikt ("In <aantal> cursussen", "In 1 cursus" of "Niet in
  gebruik").
- **FR-004**: Het aantal cursussen MUST het aantal verschillende niet-verwijderde cursussen zijn
  (van welke organisatie ook) waarvan een **gebruikte versie** minstens één onderdeel met deze video
  heeft. Gebruikte versies zijn: het concept, de live versie (de versie die Quests nu kunnen
  downloaden, spec 006) en elke versie die een niet-verwijderde organisatie heeft overgenomen
  (spec 010).
- **FR-005**: De beheerder MUST kunnen zoeken op naam, beschrijving en naam van de eigenaar (deel
  van een woord, geen verschil tussen hoofdletters en kleine letters), sorteren op naam,
  eigenaar, uploaddatum, duur, grootte en aantal cursussen (oplopend of aflopend), en filteren op
  eigenaar, soort video en "Niet in gebruik". Zoeken, sorteren en filteren MUST samenwerken en
  direct op de geladen lijst werken.
- **FR-006**: Levert zoeken of filteren niets op, dan MUST het overzicht "Geen video's gevonden"
  tonen met een knop die alle filters en de zoekterm wist.

**Videovenster**

- **FR-007**: Klikken op een video MUST een venster openen met thumbnail, naam, volledige
  beschrijving, soort, eigenaar, duur, grootte, uploaddatum, beschikbaarheid (bij "Selectief
  beschikbaar" ook de gekozen organisaties) en de lijst van cursussen die de video gebruiken,
  met per cursus de naam en de organisatie. Na sluiten MUST het overzicht er precies zo uitzien
  als ervoor (zoekterm, filters, sortering, scrollpositie).
- **FR-008**: De video zelf MUST NOT in de browser afgespeeld kunnen worden (zoals spec 002,
  FR-018).

**Wijzigen en verwijderen**

- **FR-009** *(gewijzigd door spec 026: wijzigen gaat op de kaart, net als in de videobibliotheek, zie spec 026 FR-053)*: De beheerder MUST bij elke video de naam en de beschrijving kunnen wijzigen met
  precies dezelfde regels en meldingen als de eigenaar (spec 003, FR-015, FR-016, FR-020, FR-021).
- **FR-009a** *(gewijzigd door spec 026: dezelfde nieuwe regel voor de bevestiging als de eigenaar, zie spec 003 FR-017a)*: De beheerder MUST bij elke video de beschikbaarheid kunnen wijzigen met precies
  dezelfde keuzes, regels, meldingen en bevestiging als de eigenaar (spec 003, FR-001, FR-004,
  FR-007, FR-017, FR-017a). "Alleen eigen organisatie" betekent daarbij de eigenaar, niet de
  beheerder. *(Moet nog met de stakeholder besproken worden; zie Clarifications.)*
- **FR-010**: De beheerder MUST elke video kunnen verwijderen na een expliciete bevestiging met de
  naam van de video, de eigenaar en, als hij in gebruik is, het aantal cursussen. Niet in gebruik:
  "“<naam>” van <eigenaar> verdwijnt uit de videobibliotheek van alle organisaties." In gebruik:
  "“<naam>” wordt gebruikt in <aantal> cursussen (bij 1: "in 1 cursus"). Hij verdwijnt uit de
  videobibliotheek van alle organisaties. De cursussen die hem al gebruiken, gaan hetzelfde om met
  een verwijderde video als wanneer de eigenaar hem verwijdert."
- **FR-011**: Verwijderen door de beheerder MUST precies hetzelfde effect hebben als verwijderen
  door de eigenaar: zacht verwijderen, dezelfde gevolgen voor cursussen (constitution V, spec 002
  FR-020/FR-020a) en dezelfde opruimregels voor de bestanden.
- **FR-012**: De beheerder MUST NOT video's kunnen uploaden, de eigenaar of het soort video
  kunnen wijzigen, of verwijderde video's kunnen herstellen.
- **FR-013**: Elke wijziging en elke verwijdering door de beheerder MUST in het logboek van de
  beheerder (spec 001) komen, met de naam van de video, de eigenaar en wat er veranderde.
- **FR-014**: Bij een video die intussen niet meer bestaat, MUST het systeem "Deze video is niet
  meer beschikbaar." melden en het overzicht opnieuw laden (zelfde melding als bij de eigenaar).

**Verwijderde video's die nog op de server staan**

- **FR-020**: Het overzicht MUST een filter "Verwijderd, nog op de server" hebben dat de zacht
  verwijderde video's toont waarvan het videobestand nog niet is opgeruimd (spec 002, FR-020a). Dit
  filter staat standaard uit; zonder het filter staan verwijderde video's niet in het overzicht.
- **FR-021**: Een verwijderde video MUST in de lijst het label "Verwijderd" en de verwijderdatum
  tonen, met dezelfde gegevens als andere video's (FR-003).
- **FR-022**: Het venster van een verwijderde video MUST de uitleg tonen: "Deze video is
  verwijderd, maar staat nog op de server omdat de cursussen hieronder hem nog gebruiken. Het
  bestand wordt vanzelf opgeruimd zodra geen enkele cursus hem meer gebruikt." Daaronder MUST de
  lijst staan van alle cursussen die de video nog vasthouden, met per cursus de naam, de
  organisatie en, waar dat zo is, het label "Cursus verwijderd" of "Alleen in een oude versie".
- **FR-023**: Een verwijderde video MUST alleen-lezen zijn: geen knoppen om te wijzigen, te
  verwijderen of te herstellen.

**Opslagruimte**

- **FR-015**: Bovenaan het overzicht MUST de opslagruimte van de schijf waar de video's staan
  getoond worden: totaal, gebruikt en vrij (GB, één decimaal), met een balk, en de totale grootte
  van alle video's in het overzicht, en apart de grootte van de verwijderde video's die nog op de
  server staan.
- **FR-016**: Is de vrije ruimte kleiner dan de uploadgrens (20 GB) plus de maximale videogrootte
  (10 GB), dan MUST het overzicht de waarschuwing tonen: "Er is weinig opslagruimte. Organisaties
  kunnen straks geen grote video's meer uploaden." Is de vrije ruimte al onder de uploadgrens,
  dan MUST de waarschuwing zeggen: "De opslag is vol. Organisaties kunnen geen nieuwe video's
  uploaden."
- **FR-017**: Kan de opslagruimte niet worden gelezen, dan MUST het overzicht "Opslagruimte kon
  niet worden gelezen" tonen en MUST de rest van het overzicht werken.

**Afscherming**

- **FR-018**: Alleen de ingelogde beheerder MUST het overzicht, de videogegevens, de
  cursuslijsten en de opslagruimte kunnen opvragen en video's via de beheeromgeving kunnen
  wijzigen of verwijderen; elke poging van een organisatie of een niet-ingelogde gebruiker MUST
  geweigerd worden, ongeacht hoe het verzoek is samengesteld.
- **FR-019**: De rechten van organisaties MUST ongewijzigd blijven: een organisatie wijzigt en
  verwijdert nog steeds alleen haar eigen video's (spec 003, FR-014).

### Key Entities *(include if feature involves data)*

- **Video** (bestaat): wordt gelezen, gewijzigd en zacht verwijderd zoals nu; er komen geen velden
  bij.
- **Gebruik van een video** (afgeleid, niet opgeslagen): de niet-verwijderde cursussen waarvan een
  gebruikte versie (concept, live versie of overgenomen versie, FR-004) een onderdeel
  (`CourseStep`) met de video heeft.
- **Vasthouden van een verwijderde video** (afgeleid, niet opgeslagen): alle cursussen, ook
  verwijderde, waarvan een versie (ook een oude) een onderdeel met de video heeft; zolang die er
  zijn, blijft het bestand op de server (spec 002, FR-020a).
- **Opslagruimte** (afgeleid, niet opgeslagen): totaal, gebruikt en vrij van de schijf waar de
  videobestanden staan, op het moment van laden.
- **Logboekregel** (bestaat, spec 001): krijgt nieuwe soorten acties voor het wijzigen (naam,
  beschrijving, beschikbaarheid) en verwijderen van een video door de beheerder.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: De beheerder kan binnen 30 seconden na het openen van het overzicht vinden of een
  bepaalde video in gebruik is en in welke cursussen.
- **SC-002**: Het overzicht toont 100% van de niet-verwijderde video's op de server, en het aantal
  cursussen klopt voor elke video met het aantal niet-verwijderde cursussen dat de video in het
  concept, de live versie of een overgenomen versie bevat (FR-004).
- **SC-003**: Met 500 video's laadt het overzicht binnen 3 seconden en werken zoeken, sorteren en
  filteren zonder merkbare vertraging.
- **SC-004**: Elke wijziging of verwijdering door de beheerder geeft precies hetzelfde resultaat
  voor organisaties en cursussen als dezelfde actie door de eigenaar (0 verschillen in de
  handmatige test).
- **SC-005**: De getoonde vrije ruimte wijkt hooguit 1 GB af van de werkelijke vrije ruimte op het
  moment van laden.
- **SC-006**: 0 verzoeken van organisaties of niet-ingelogde gebruikers naar de videofuncties van
  de beheerder slagen.

## Assumptions

- "Op de VPS" betekent alle video's in het systeem: er is één server (constitution II) en alle
  video's staan daar.
- De beheerder hoeft video's niet te kunnen afspelen; de thumbnail en de gegevens zijn genoeg.
- Het aantal cursussen telt alleen niet-verwijderde cursussen en alleen het concept en de
  gepubliceerde versie, omdat dat de cursussen zijn die nog gebruikt of bewerkt worden. Oude
  versies en verwijderde cursussen houden de bestanden wel vast (spec 002, FR-020a), maar tellen
  niet als "in gebruik".
- De opslagruimte wordt bij elk laden van het overzicht opnieuw gelezen; er is geen geschiedenis of
  grafiek van het verbruik door de tijd. De server kan de vrije ruimte al lezen (spec 002,
  FR-004a), dus het tonen ervan is mogelijk.
- De uploadgrens van 20 GB en de maximale videogrootte van 10 GB zijn de bestaande instellingen uit
  spec 002; verandert de instelling, dan verandert de waarschuwing mee.
- Organisaties krijgen geen melding als de beheerder hun video wijzigt of verwijdert; het logboek
  van de beheerder legt het vast.
- Het ERD verandert niet; het logboek krijgt alleen nieuwe soorten acties.
- Buiten scope: uploaden door de beheerder, eigendom overdragen, verwijderde video's herstellen,
  bestanden direct van schijf wissen, opslaglimieten of schijfgebruik per organisatie, verbruik
  over de tijd, bestanden op schijf zonder video in het systeem (bijv. van afgebroken uploads),
  hoe vaak Quests een video downloaden, toestemming van of meldingen aan organisaties (wordt
  besproken met de stakeholder, zie `docs/backlog.md`).
