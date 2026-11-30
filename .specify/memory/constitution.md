<!--
Sync Impact Report
- Versie: 3.0.0 → 3.0.1 (PATCH: verduidelijking principe III)
- Gewijzigde principes:
  III. Video's via nginx: "360°-video's MUST als bestanden op schijf" wordt "Video's (360° en
  plat) MUST als bestanden op schijf". Geen inhoudelijke wijziging: sinds spec 012
  (specs/012-flat-video-mode) zijn er ook platte video's, en de regels golden al voor elk
  videobestand.
- Templates: niet aangepast
- Volgwerk: geen

Vorige wijziging: 2.0.0 → 3.0.0 (MAJOR: regel over verwijderde video's in principe V opnieuw
  gedefinieerd)
- Gewijzigde principes:
  V. Zachte verwijdering: "bij opnieuw publiceren MUST een vervangende video gekozen worden"
  is vervangen. Een verwijderde video blijft werken in een gepubliceerde cursus, ook in een
  nieuwe versie daarvan; alleen een cursus die niet gepubliceerd is (of een oude versie uit de
  geschiedenis die opnieuw gepubliceerd wordt) moet eerst een andere video kiezen.
- Toegevoegde secties: geen
- Verwijderde secties: geen
- Templates: niet aangepast (lezen de constitution tijdens runtime)
- Volgwerk: specs/006-course-publishing (FR-012, plan Constitution Check) volgt deze regel;
  specs/005-course-step-branching noemt nog de oude regel bij "Onbeschikbare video" (historisch,
  niet aangepast)
- Uitgestelde TODO's: verduidelijking "eerst zacht, echt weg als niemand hem meer gebruikt"
  (docs/backlog.md, "Cursussen en video's van verwijderde cursussen echt opruimen")

Vorige wijziging: 1.0.0 → 2.0.0 (MAJOR: principe VI opnieuw gedefinieerd; alle code Engels,
Nederlands alleen voor teksten die de klant ziet)
-->

# Futurelabs VR Lifeguard CMS Constitution

## Core Principles

### I. Vaste technologiestack

- De frontend MUST in Vue gebouwd worden.
- De backend MUST een Express.js-applicatie in JavaScript zijn die ES modules gebruikt
  (`"type": "module"`, `import`/`export`; geen CommonJS `require`).
- De database MUST MariaDB 11.8 zijn.
- Afwijken van deze stack (andere taal, framework of database) vereist een amendement op
  deze constitution.

**Rationale**: één vaste, kleine stack houdt het project overzichtelijk en onderhoudbaar
voor een klein team.

### II. Docker op één VPS

- Alle onderdelen (frontend, API, database, nginx) MUST als Docker-containers draaien,
  samen gedefinieerd in Docker Compose.
- De productieomgeving MUST op één enkele VPS draaien; ontwerpen MUST NOT uitgaan van
  meerdere servers, managed cloud-diensten of externe objectopslag.
- Persistente data (database en videobestanden) MUST in volumes of bind mounts staan,
  zodat containers zonder dataverlies opnieuw gebouwd kunnen worden.

**Rationale**: één VPS is de gekozen hostingvorm; eenvoud en voorspelbare kosten gaan
voor schaalbaarheid.

### III. Video's via nginx, API alleen voor toegangscontrole

- Video's (360° en plat, spec 012) MUST als bestanden op schijf worden opgeslagen, niet in de
  database.
- nginx MUST de videobytes serveren. De API MUST alleen controleren of de aanvrager
  toegang heeft (bijvoorbeeld via `auth_request` of `X-Accel-Redirect`) en MUST NOT
  zelf videobytes streamen of teruggeven.
- De database bewaart alleen metadata en het bestandspad van een video.

**Rationale**: video's zijn groot; nginx is hier efficiënt in (range requests, caching),
terwijl Node.js-processen vrij blijven voor API-verzoeken.

### IV. Geen geheimen in git

- Wachtwoorden, API-sleutels, tokens en andere geheimen MUST NOT in git gecommit worden.
- Geheimen MUST alleen in `.env`-bestanden staan; `.env` MUST in `.gitignore` staan.
- Een `.env.example` met alle benodigde variabelen en zonder echte waarden MUST in de
  repository aanwezig zijn.
- Gebruikerswachtwoorden MUST gehasht worden opgeslagen met een sterk algoritme
  (bijv. bcrypt of argon2), nooit als platte tekst.

**Rationale**: een gelekt geheim in de git-geschiedenis is vrijwel niet meer te
verwijderen.

### V. Zachte verwijdering (deletedAt)

- Het verwijderen van video's en cursussen MUST zacht gebeuren: er wordt een
  `deletedAt`-tijdstempel gezet; het record en (voor video's) het bestand blijven bestaan.
- Standaardqueries MUST records met een gevulde `deletedAt` uitsluiten, tenzij een
  functie expliciet met verwijderde records moet werken (zoals de versiegeschiedenis).
- Cursusversies (het concept, de gepubliceerde versie en oude versies in de geschiedenis)
  MUST hun verwijzingen naar zacht verwijderde video's behouden.
- Een zacht verwijderde video blijft werken in een gepubliceerde cursus: zit hij in de
  versie die nu gepubliceerd is, dan mag hij ook mee in een nieuwe versie van die cursus.
- Is een cursus niet gepubliceerd (nooit gepubliceerd of ingetrokken) en zit er een zacht
  verwijderde video in, dan MUST vóór het publiceren een andere video gekozen worden. Dat
  geldt ook voor het opnieuw publiceren van een oude versie uit de geschiedenis.

**Rationale**: de stakeholder heeft bevestigd dat verwijderen zacht is, zodat de
versiegeschiedenis van cursussen intact blijft (zie FR-11 en FR-13). Alleen een
gepubliceerde cursus houdt een verwijderde video in gebruik (FR-13); een cursus die niet
gepubliceerd is, mag hem daarom niet opnieuw in gebruik nemen.

### VI. Taalconventies

- Alles in de code MUST in het Engels zijn, zonder uitzondering: namen van tabellen,
  velden, variabelen, functies en bestanden, routes (API en frontend), codecommentaar,
  foutcodes, logregels en configuratiesleutels.
- Nederlands MUST alleen gebruikt worden voor teksten die de klant ziet: teksten in de
  gebruikersinterface en meldingen die een gebruiker te zien krijgt (zoals het veld
  `message` in een foutresponse van de API). Deze teksten volgen de specificatie van de
  betreffende feature.
- Documentatie en specificaties (`docs/`, `specs/`, deze constitution) zijn geen code en
  MUST in het Nederlands zijn.

**Rationale**: Engelse code sluit aan bij frameworks en bibliotheken en is voor elke
ontwikkelaar leesbaar; de klant ziet alleen Nederlands. Nederlandse documentatie sluit aan
bij het team en de stakeholder.

## Bronnen en domeinregels

- De requirements (`docs/Requirements.docx`) en het ERD
  (`docs/Diagrams.simp`) zijn de bron van waarheid voor
  functionaliteit en datamodel. Specificaties en plannen MUST hiernaar verwijzen en
  afwijkingen expliciet benoemen.
- Het databaseschema MUST het ERD volgen; wijzigingen aan het datamodel MUST ook in het
  ERD worden doorgevoerd.
- Prioriteit volgens de stakeholder: eerst moet de volledige workflow werken (cursus
  maken in het CMS, publiceren, downloaden op de Quest en uitvoeren) voordat
  Should-requirements worden opgepakt.

## Ontwikkelworkflow

- Features doorlopen de Spec Kit-flow: specify → (clarify) → plan → tasks → implement.
- Elk plan MUST een Constitution Check bevatten die bovenstaande principes toetst;
  afwijkingen MUST in het plan gemotiveerd worden.
- Ontwikkeling gebeurt op de branch `Development`; `main` bevat alleen werk dat via een
  pull request is samengevoegd.

## Governance

- Deze constitution gaat boven andere werkafspraken binnen dit project.
- Wijzigingen gebeuren via een amendement op `.specify/memory/constitution.md`, met een
  korte motivering en een bijgewerkt versienummer.
- Versiebeheer volgt semantic versioning: MAJOR voor het verwijderen of herdefiniëren van
  principes, MINOR voor nieuwe principes of secties, PATCH voor verduidelijkingen.
- Elke pull request en review MUST controleren of de wijziging aan deze principes voldoet.

**Version**: 3.0.1 | **Ratified**: 2026-10-20 | **Last Amended**: 2026-11-30
