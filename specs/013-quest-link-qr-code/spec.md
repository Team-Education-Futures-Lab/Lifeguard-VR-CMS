# Feature Specification: QR-code en uitleg bij "Quest koppelen"

**Feature Branch**: `Development` (spec-map: `specs/013-quest-link-qr-code`)

**Created**: 2026-12-02

**Status**: Draft

**Input**: User description: "QR-code en uitleg op de pagina "Quest koppelen" (wens 2026-11-30,
CMS-backlog "QR-code bij Quest koppelen"; Quest-backlog "Koppelen met een QR-code (passthrough)").
Probleem nu: een organisatie koppelt een Quest door de koppelcode van 8 tekens
(`Organisation.questLinkCode`) in VR in te typen. Dat is omslachtig. De Quest-app krijgt een knop om
de QR-code met de camera van de bril te scannen (eigen spec in de Quest-app-repo). Wat er moet
komen: op de pagina "Quest koppelen" naast de koppelcode een QR-code van precies dezelfde
koppelcode; de QR-code wordt in de browser gemaakt, er komt niets bij in de backend en het
API-contract (specs/007-quest-api/contracts/quest-api.md) verandert niet; vernieuwt de organisatie
de koppelcode, dan verandert de QR-code meteen mee (oude Quests krijgen zoals nu 401
relink_required); op dezelfde pagina een korte uitleg in eenvoudige taal: wat koppelen is en hoe
het werkt, met de vermelding dat scannen alleen op Quest 3 en 3S kan en dat de code intypen altijd
werkt. Uitzoeken en afstemmen met de Quest-app: wat er precies in de QR-code staat, grootte en
contrast, welke bibliotheek, of de QR-code te printen of te downloaden moet zijn. Geheimen: de
QR-code is net zo gevoelig als de koppelcode zelf. Buiten scope: wijzigingen aan de Quest-API,
inloggen of koppelen via een link, de Quest-app zelf." (volledige tekst: zie de opdracht bij
`/speckit-specify` van 2026-12-02)

**Bronnen**: `docs/Requirements.docx` NFR-03 (eenvoudige taal); de QR-code zelf staat niet in de
requirements (wens van de stakeholder, 2026-11-30). Geen wijziging aan het ERD (`docs/Diagrams.simp`):
er komt geen data bij. Bouwt voort op spec 007 (FR-017, FR-018: de pagina "Quest koppelen" en het
vernieuwen van de koppelcode) en het contract `specs/007-quest-api/contracts/quest-api.md`
(ongewijzigd). Backlog: `docs/backlog.md` "QR-code bij Quest koppelen" en
`docs/backlog-quest-app.md` "Koppelen met een QR-code (passthrough)".

## Begrippen

- **Koppelcode**: de bestaande code van 8 tekens van een organisatie (spec 007) waarmee een Quest
  aan die organisatie gekoppeld wordt. Niet de code waarmee je inlogt.
- **QR-code**: een vierkant plaatje met zwarte en witte vlakjes dat een camera kan lezen. In deze
  feature bevat het de koppelcode met het vaste voorvoegsel `LIFEGUARDVR:` (zie FR-002).
- **Inhoud van de QR-code**: de tekst die een lezer uit de QR-code haalt. Dit is het afgesproken
  koppelvlak met de Quest-app en moet in beide specs letterlijk gelijk zijn.

## Beslissingen

Deze punten volgen uit de opdracht of zijn door deze spec ingevuld waar de opdracht niets zei
(gemarkeerd met *voorstel*).

1. **Geen wijziging aan backend, database of Quest-API.** De QR-code wordt in de browser gemaakt uit
   de koppelcode die de pagina nu al ophaalt. De Quest-app stuurt na het scannen dezelfde koppelcode
   naar `POST /link` als na intypen.
2. **Geen externe dienst.** De QR-code wordt op het apparaat van de gebruiker gemaakt; de
   koppelcode gaat daarvoor nergens heen.
3. *Voorstel*: **Altijd zichtbaar.** De QR-code staat direct naast (of onder) de koppelcode, zonder
   extra klik. Hij is niet gevoeliger dan de code, die nu ook direct zichtbaar is.
4. *Voorstel*: **Leesbaarheid gaat voor vormgeving**: donkere vlakjes op wit met een witte rand,
   geen logo of kleur in de QR-code, en zo groot dat een Quest-camera hem van een laptopscherm op
   30–60 cm kan lezen (FR-005). De precieze maat wordt in het plan bepaald en met een echte Quest 3
   getest.
5. *Voorstel*: **De bibliotheek** waarmee de QR-code gemaakt wordt, kiest het plan (eis: werkt
   helemaal in de browser, geen netwerkverkeer, onderhouden en met een gangbare licentie).

## Clarifications

### Session 2026-12-02

- Q: Wat staat er in de QR-code: alleen de 8 tekens of met een vast voorvoegsel? → A: Het
  voorvoegsel `LIFEGUARDVR:` plus de koppelcode (bijv. `LIFEGUARDVR:QZ7K2M9X`); de Quest-app
  accepteert alleen dat formaat en negeert andere QR-codes (FR-002).
- Q: Moet de QR-code te printen of te downloaden zijn? → A: Nee, alleen op het scherm; printen en
  downloaden zijn buiten scope (FR-011).
- Q: Wat staat er in de uitleg zolang de Quest-app nog niet kan scannen? → A: Niets: de QR-code en de
  uitleg gaan pas live als de Quest-app-versie met "QR-code scannen" uit is (FR-013). *Herzien
  2026-12-02 (bouwfase), zie hieronder.*
- Q: Noemt de uitleg ook dat de bril om toestemming voor de camera vraagt? → A: Nee; de
  toestemming en wat er gebeurt als die geweigerd wordt, regelt de Quest-app helemaal zelf (FR-007).
- Q: Hoe heet de app in het menu van de bril? → A: `LifeGuard VR`; zo noemt de uitleg hem (FR-007).
- Q: Moet de feature achter een schakelaar tot de Quest-app uit is? → A: Nee (besluit van de gebruiker
  in de bouwfase): de QR-code en de uitleg staan er gewoon in, overal; het releasemoment is geen deel
  van deze feature (FR-013).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - De koppelcode als QR-code zien (Priority: P1)

Een gebruiker van een organisatie opent in het CMS "Quest koppelen". Naast de koppelcode staat een
QR-code met dezelfde code. Zij zet de Quest 3 op, kiest in de app "QR-code scannen" en houdt de bril
voor het laptopscherm; de Quest is gekoppeld zonder dat zij iets hoeft in te typen.

**Why this priority**: Dit is de kern van de wens: koppelen zonder lange code intypen in VR.

**Independent Test**: Open "Quest koppelen" en lees de QR-code met een willekeurige QR-lezer
(bijvoorbeeld een telefoon): de inhoud is precies de afgesproken tekst met de koppelcode die op de
pagina staat (FR-002). Samen met de Quest-app: scan de code met een Quest 3 van 30–60 cm; de Quest
is gekoppeld aan deze organisatie.

**Acceptance Scenarios**:

1. **Given** een ingelogde gebruiker van een organisatie, **When** zij "Quest koppelen" opent,
   **Then** ziet zij de QR-code met daaronder de koppelcode (gewijzigd door spec 025), waarbij de inhoud van de QR-code precies
   overeenkomt met FR-002 voor die koppelcode.
2. **Given** de pagina "Quest koppelen" is open, **When** de gebruiker de koppelcode overtypt,
   **Then** werkt dat zoals nu; de knop "Kopiëren" is er niet meer (gewijzigd door spec 025) (de QR-code verandert niets aan de bestaande functies).
3. **Given** een Quest 3 of 3S met de Quest-app die QR-scannen ondersteunt, **When** de gebruiker de
   QR-code van 30–60 cm van een laptopscherm scant, **Then** koppelt de Quest aan deze organisatie,
   net als bij intypen van de code.
4. **Given** de koppelcode kon niet geladen worden, **When** de pagina een foutmelding toont,
   **Then** staat er ook geen QR-code (geen lege of oude QR-code).

---

### User Story 2 - De QR-code verandert mee met een nieuwe koppelcode (Priority: P1)

Een organisatie maakt een nieuwe koppelcode (bijvoorbeeld omdat een bril kwijt is). De QR-code op de
pagina toont direct de nieuwe code; de oude QR-code en de oude code werken niet meer.

**Why this priority**: Een QR-code met een oude code zou een Quest laten falen bij koppelen en de
gebruiker in verwarring brengen; vernieuwen moet ook de QR-code veilig maken.

**Independent Test**: Noteer de inhoud van de QR-code, kies "Nieuwe koppelcode maken" en bevestig:
zonder de pagina te herladen bevat de QR-code nu de nieuwe code. Een Quest die met de oude code
gekoppeld was, krijgt bij het volgende verzoek `401 relink_required` (bestaand gedrag, spec 007).

**Acceptance Scenarios**:

1. **Given** de pagina toont code A en de QR-code van A, **When** de gebruiker een nieuwe code B
   maakt, **Then** tonen zowel de code als de QR-code direct B, zonder herladen.
2. **Given** het maken van een nieuwe code mislukt, **When** de foutmelding verschijnt, **Then**
   blijven de oude code en de QR-code van de oude code staan (die zijn dan nog geldig).
3. **Given** de gebruiker heeft net een nieuwe code gemaakt, **When** iemand de oude QR-code (van een
   foto of een andere open pagina) scant, **Then** weigert het CMS de koppeling zoals bij een
   onbekende code nu (`401 invalid_link_code`).

---

### User Story 3 - Uitleg over koppelen op de pagina (Priority: P2)

Een gebruiker die nog nooit een Quest heeft gekoppeld, leest op de pagina in een paar zinnen wat
koppelen is en hoe het moet, zodat zij zonder hulp aan de slag kan.

**Why this priority**: Zonder uitleg weet een nieuwe gebruiker niet wat de code of QR-code is en dat
scannen niet op elke Quest kan; de QR-code werkt ook zonder uitleg, dus P2.

**Independent Test**: Open "Quest koppelen" en controleer dat de uitleg de punten uit FR-007 noemt,
in eenvoudige taal (korte zinnen, geen vaktermen zoals "passthrough", "API" of "token").

**Acceptance Scenarios**:

1. **Given** de pagina "Quest koppelen", **When** de gebruiker hem opent, **Then** leest zij wat
   koppelen is: de bril hoort daarna bij deze organisatie en kan haar cursussen downloaden.
2. **Given** de pagina "Quest koppelen", **When** de gebruiker de uitleg leest, **Then** staan er de
   stappen: de app openen op de bril, "QR-code scannen" kiezen en de bril voor het scherm houden, of
   de code intypen.
3. **Given** de pagina "Quest koppelen", **When** de gebruiker de uitleg leest, **Then** staat er dat
   scannen alleen op een Quest 3 of 3S kan en dat de code intypen altijd werkt (ook op een Quest 2).
4. **Given** de koppelcode kon niet geladen worden, **When** de pagina de foutmelding toont, **Then**
   blijft de uitleg wel staan.

---

### Edge Cases

- **De koppelcode laadt nog**: er staat nog geen QR-code (en geen QR-code van een lege tekst); zodra
  de code er is, verschijnen code en QR-code samen.
- **Nieuwe code wordt gemaakt**: tot de nieuwe code er is, blijft de oude QR-code staan (die is dan
  nog geldig); daarna wisselen code en QR-code tegelijk.
- **De QR-code kan in de browser niet gemaakt worden** (onverwachte fout): de koppelcode blijft
  zichtbaar en bruikbaar, op de plek van de QR-code staat een korte melding dat de QR-code niet
  getoond kan worden en dat de gebruiker de code kan intypen. De pagina werkt verder.
- **Smal scherm (telefoon, smal venster)**: de QR-code komt onder de code in plaats van ernaast,
  en blijft vierkant en volledig zichtbaar.
- **Donkere omgeving of afwijkende kleuren van de pagina**: de QR-code blijft donker op wit met een
  witte rand, ongeacht de kleuren eromheen.
- **Iemand scant de QR-code met een telefoon**: de telefoon toont alleen de tekst
  (`LIFEGUARDVR:` + code); er is geen link en er gebeurt niets in het CMS (inloggen of koppelen via
  een link is buiten scope).
- **De Quest scant een andere QR-code** (zonder het voorvoegsel): de Quest-app negeert hem of meldt
  dat het geen koppelcode van LifeGuard VR is; dat regelt de Quest-app-spec.
- **Printen of een schermafbeelding**: het CMS biedt geen print- of downloadknop (FR-011). Een
  schermafbeelding of printen via de browser kan de gebruiker zelf; dat is hetzelfde risico als de
  code opschrijven, en vernieuwen maakt hem ongeldig.
- **Schermlezer**: de QR-code heeft een korte omschrijving ("QR-code van de koppelcode"); de code
  zelf staat al als tekst op de pagina en wordt niet nog eens voorgelezen.
- **De Quest-app kent QR-scannen nog niet** (oude app-versie of Quest 2): de gebruiker typt de code in
  zoals nu; de uitleg zegt dat dit altijd werkt.

## Requirements *(mandatory)*

### Functional Requirements

**QR-code**

- **FR-001**: De pagina "Quest koppelen" MUST boven de koppelcode (gewijzigd door spec 025) een
  QR-code tonen zodra de koppelcode geladen is, voor iedereen die de koppelcode op die pagina nu ook
  ziet. Er komen geen nieuwe rechten of pagina's bij.
- **FR-002**: De inhoud van de QR-code MUST precies zijn: het vaste voorvoegsel `LIFEGUARDVR:`
  direct gevolgd door de koppelcode, bijvoorbeeld `LIFEGUARDVR:QZ7K2M9X` (20 tekens, geen spaties of
  regeleinde ervoor of erna). De koppelcode staat erin precies zoals op de pagina (hoofdletters). De
  Quest-app accepteert alleen QR-codes met dit voorvoegsel en negeert andere QR-codes; dit formaat
  MUST in de Quest-app-spec letterlijk gelijk zijn.
- **FR-003**: De QR-code MUST op het apparaat van de gebruiker gemaakt worden. De koppelcode MUST NOT
  daarvoor naar een andere server of dienst gestuurd worden, en MUST NOT in een URL,
  bestandsnaam, logregel of foutmelding terechtkomen.
- **FR-004**: Wordt de koppelcode vernieuwd (spec 007 FR-018), dan MUST de QR-code direct de nieuwe
  code tonen, zonder herladen. Mislukt het vernieuwen, dan MUST de QR-code van de huidige (nog
  geldige) code blijven staan. Er staat nooit een QR-code van een andere code dan de code die op de
  pagina als tekst staat.
- **FR-005**: De QR-code MUST goed leesbaar zijn voor een camera: donkere vlakjes op een witte
  achtergrond met een witte rand eromheen, zonder logo of kleurverloop, en op een gewoon laptopscherm
  (13–16 inch, standaard zoom) minstens ongeveer 8 cm breed, zodat een Quest 3 hem van 30–60 cm kan
  lezen. Dit geldt ongeacht de kleuren van de rest van de pagina.
- **FR-006**: Kan de QR-code niet gemaakt worden, dan MUST de pagina in plaats daarvan een korte
  melding tonen ("De QR-code kan niet getoond worden. Typ de code in op de Quest.") en MUST de
  koppelcode en vernieuwen gewoon blijven werken (gewijzigd door spec 025). Kan de koppelcode niet geladen worden,
  dan MUST er geen QR-code staan (alleen de bestaande foutmelding).

**Uitleg**

- **FR-007**: De pagina MUST een korte uitleg in eenvoudige taal tonen (NFR-03) die in elk geval
  zegt:
  - wat koppelen is: de bril hoort daarna bij deze organisatie en kan haar cursussen downloaden;
  - hoe het werkt: open de app LifeGuard VR op de bril en kies "QR-code scannen" en houd de bril voor
    het scherm, of typ de code in;
  - dat scannen alleen kan op een Quest 3 of 3S, en dat de code intypen altijd werkt;
  - bij de koppelcode: "Met deze code log je niet in op deze website." (gewijzigd door spec 025).

  De uitleg zegt niets over toestemming voor de camera; die vraag, en een melding als de gebruiker
  weigert, regelt de Quest-app zelf.
- **FR-008**: De naam van de knop in de uitleg ("QR-code scannen") MUST gelijk zijn aan de naam van
  de knop in de Quest-app (af te stemmen met de Quest-app-spec).
- **FR-009**: De uitleg MUST zichtbaar blijven als de koppelcode niet geladen kon worden.

**Afbakening**

- **FR-010**: De backend, de database en het contract `specs/007-quest-api/contracts/quest-api.md`
  MUST NOT veranderen. `POST /link` blijft de enige manier om te koppelen.
- **FR-011**: De QR-code staat alleen op het scherm. De pagina MUST NOT een knop krijgen om de
  QR-code te printen of als afbeelding te downloaden (buiten scope).
- **FR-012**: Bestaande functies van de pagina (code tonen, nieuwe code maken met
  bevestiging, toast) MUST ongewijzigd blijven werken. De knop "Kopiëren" is vervallen (gewijzigd door spec 025).
- **FR-013**: De QR-code en de uitleg staan altijd op de pagina, zonder schakelaar of aparte
  instelling per omgeving. Wanneer dit in productie komt, valt buiten deze feature (Clarifications).

### Key Entities *(include if feature involves data)*

- **Organisatie – koppelcode** (bestaand, `Organisation.questLinkCode`): 8 tekens uit een vaste set
  van cijfers en hoofdletters (spec 007). Deze feature leest hem alleen; er komt geen veld bij en
  niets wordt opgeslagen.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Bij 10 van de 10 keer openen van de pagina (ook direct na het vernieuwen van de code)
  geeft een gewone QR-lezer precies de inhoud uit FR-002 met de code die op dat moment als tekst op de
  pagina staat.
- **SC-002**: In een gezamenlijke test met de Quest-app leest een Quest 3 de QR-code van een
  laptopscherm (13–16 inch, standaard zoom, normaal kantoorlicht) op 30, 45 en 60 cm afstand, in
  minstens 9 van de 10 pogingen per afstand binnen 5 seconden.
- **SC-003**: Een Quest koppelen met de QR-code kost een gebruiker minder dan 1 minuut vanaf het
  openen van de app op de bril (nu met intypen: zie Quest-app spec 002, SC-001 < 2 min).
- **SC-004**: Tijdens het maken en tonen van de QR-code gaat er geen enkel netwerkverzoek met de
  koppelcode van de browser naar een andere bestemming dan het CMS zelf (te controleren in de
  netwerkweergave van de browser).
- **SC-005**: Een testgebruiker die nog nooit een Quest heeft gekoppeld, kan na het lezen van de
  uitleg zonder hulp zeggen wat koppelen doet en welke van de twee manieren op haar bril werkt.

## Assumptions

- De Quest-app krijgt in een eigen spec (Quest-app-repo) de knop "QR-code scannen" en leest de
  inhoud uit FR-002; de twee specs worden op FR-002 en FR-008 op elkaar afgestemd.
- Wie een app-versie zonder scannen of een Quest 2 heeft, ziet de knop niet; de uitleg zegt dat de
  code intypen altijd werkt (FR-007).
- Scannen kan alleen op Quest 3 en 3S met een recente Horizon OS en na toestemming voor de camera
  (`docs/backlog-quest-app.md`); dat regelt de Quest-app, niet het CMS.
- De gebruiker scant meestal van een laptopscherm; een telefoon- of tabletscherm werkt ook, maar
  daar is niet op getest.
- De QR-code is even gevoelig als de koppelcode: wie de pagina mag zien, mag ook de QR-code zien. Een
  foto van het scherm is hetzelfde risico als een foto van de code nu; vernieuwen maakt beide
  ongeldig.
- De bestaande paginatekst "Vul hem in op de Quest" wordt vervangen door de uitleg uit FR-007.
- Hoe de QR-code technisch gemaakt wordt (bibliotheek, foutcorrectieniveau, maat in pixels) bepaalt
  het plan, binnen FR-003 en FR-005.
