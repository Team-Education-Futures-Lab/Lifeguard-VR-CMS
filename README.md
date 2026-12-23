# Content Management systeem

CMS voor de Futurelabs VR Lifeguard-cursussen. Een beheerder maakt organisaties aan; docenten
loggen in namens hun organisatie. Zie `specs/` voor de specificaties per feature.

- `backend/`: Express 5-API (Node.js 22, ES modules), MariaDB via Knex
- `frontend/`: Vue 3-app (Vite) voor het CMS, plus de lichte telefoonpagina van de klassikale
  les (`join.html`). Alles werkt via de API.
- `nginx/`: configuratie van de webserver (frontend, `/api` naar de API, `/media/logos` uit het
  logos-volume, video's en thumbnails via `X-Accel-Redirect` uit het videos-volume, de
  live-updates van de klassikale les zonder buffering, de telefoonpagina op `/join`, en de
  beveiligingsheaders)
- `e2e/`: end-to-end tests met Playwright
- `docker-compose.yml`: alle onderdelen als containers

## Vereisten

- Docker met Docker Compose
- Node.js 22 (alleen nodig om zonder Docker te ontwikkelen of te testen)
- `ffmpeg`/`ffprobe` op het `PATH`, alleen om de backendtests zonder Docker te draaien (de
  API-image heeft ffmpeg al)
- `openssl` voor het lokale certificaat (zit bij Git Bash op Windows)

## Starten

1. Maak `.env` aan op basis van `.env.example` en vul alle waarden in. `.env` wordt nooit
   gecommit. Gebruik lange, willekeurige databasewachtwoorden.
2. Maak een lokaal certificaat aan (de sessiecookie is `Secure`, dus HTTPS is nodig):

   ```bash
   sh nginx/dev-cert.sh
   ```

3. Bouw en start alles:

   ```bash
   docker compose up -d --build
   ```

4. Voer de databasemigraties uit:

   ```bash
   docker compose exec api npx knex migrate:latest
   ```

5. Maak de eerste beheerder aan; het wachtwoord wordt gevraagd (minimaal 10 tekens):

   ```bash
   docker compose exec api node scripts/create-admin.js beheer
   ```

6. Open `https://localhost/admin/login`. De browser waarschuwt voor het zelfondertekende
   certificaat; dat is lokaal verwacht.

Docenten loggen in op `https://localhost/login` met de organisatiecode en het wachtwoord die
de beheerder heeft ingesteld.

## Tests

Backend (integratietests tegen een echte MariaDB in Docker):

```bash
docker compose --profile test run --rm api-test
```

Frontend:

```bash
docker compose run --rm web-build npm test
```

Zonder Docker voor de backend: start alleen de testdatabase
(`docker compose --profile test up -d db-test`, bereikbaar op `localhost:3307`) en voer
daarna `npm test` uit in `backend/`. In `frontend/` werkt `npm test` zonder database.

Linten: `npm run lint` in `backend/` en in `frontend/`.

End-to-end (Playwright), in een eigen omgeving met een lege database op `https://localhost:9443`,
die na afloop weer wordt opgeruimd. Eenmalig `npm ci` in `e2e/` en `e2e/.env` met
`E2E_ADMIN_LOGIN` en `E2E_ADMIN_PASSWORD`; daarna in `e2e/`:

```bash
npm run test:local
```

Eén map draaien kan ook (`npm run test:local -- tests/017-classroom-session`); met `--keep` blijft
de omgeving na afloop draaien.

De testvideo's staan in `backend/tests/fixtures/videos/`. Opnieuw maken (zonder lokale ffmpeg):

```bash
docker run --rm -v "$PWD/backend/tests/fixtures/videos:/work" -w /work alpine:3 sh -c "apk add --no-cache ffmpeg && sh make-fixtures.sh"
```

## Videobibliotheek

Video's (MP4, H.264, twee keer zo breed als hoog, standaard maximaal 5760×2880) worden al in
het uploadvenster gecontroleerd, vóórdat er iets wordt verstuurd: de browser leest met
[mp4box.js](https://github.com/gpac/mp4box.js) alleen de kop van het bestand. Daarna worden ze
hervatbaar geüpload met het tus-protocol en op de server nog een keer gecontroleerd (ffprobe). Ze staan op het eigen Docker-volume
`videos` (`VIDEOS_DIR`, in Docker `/data/videos`), nooit onder `/media`. Instellingen in `.env`
(1 GB = 1024³ bytes):

| Variabele | Standaard | Betekenis |
| --- | --- | --- |
| `VIDEOS_DIR` | – (verplicht) | map voor video's en thumbnails; nooit binnen `LOGOS_DIR` |
| `VIDEO_MAX_SIZE_GB` | 10 | maximale grootte per video |
| `VIDEO_MIN_FREE_SPACE_GB` | 20 | vrije schijfruimte die na een upload moet overblijven |
| `VIDEO_MAX_PARALLEL_UPLOADS` | 1 | uploads tegelijk per browsertabblad (alleen de browser dwingt dit af) |
| `UPLOAD_EXPIRY_HOURS` | 24 | onvoltooide uploads zonder nieuw deel worden daarna opgeruimd |
| `VIDEO_MAX_WIDTH` | 5760 | maximale breedte in beeldpunten (server en uploadvenster) |
| `VIDEO_MAX_HEIGHT` | 2880 | maximale hoogte in beeldpunten (server en uploadvenster) |
| `VIDEO_DEFAULT_VISIBILITY` | `private` | beschikbaarheid van een upload die geen keuze meestuurt: `public`, `selective` of `private`. Het venster "Video toevoegen" stuurt altijd een keuze mee en begint op Privé; een ongeldige waarde geeft `private` en een waarschuwing in de log |

Na een wijziging: `docker compose up -d api`.

Een verwijderde video blijft eerst als rij bestaan (zacht verwijderd). Een opruimtaak in de API
(bij het starten en daarna elke 15 minuten) wist het videobestand en de thumbnail zodra geen
onderdeel van een cursus er nog naar verwijst, ook niet van een verwijderde cursus; daarvoor is
geen instelling (specs/002 FR-020a).

De bibliotheek is gedeeld tussen organisaties (specs/003). Per video kiest de uploader
"Publiek" (alle organisaties), "Selectief" (gekozen organisaties) of
"Privé" (alleen de eigen organisatie), en optioneel een beschrijving van maximaal 1000 tekens. Alleen de
eigenaar kan naam, beschrijving en beschikbaarheid wijzigen of de video verwijderen; andere
organisaties zien de video met de naam van de eigenaar. Zoeken, sorteren en filteren gebeurt in
de browser op de volledige lijst.

Om een grote bibliotheek te testen (alleen ontwikkeling; zonder `-e NODE_ENV=development`
weigert het script in de productiecontainer):

```bash
docker compose exec -e NODE_ENV=development api node scripts/seed-videos.js <organisatiecode> 200 public
```

Het derde argument is `public` of `private` (standaard `private`).

## Sessies

Een sessie eindigt bij uitloggen, bij het sluiten van de browser en na 60 minuten zonder
activiteit. Voor handmatig testen kan `SESSION_IDLE_TIMEOUT_MINUTES` in `.env` tijdelijk lager
(bijvoorbeeld 2); herstart daarna de API (`docker compose up -d api`) en zet de waarde terug
op 60.

## Quest-API

De Unity-app op de Quest praat met het CMS via `/api/quest/v1` (zie
[specs/007-quest-api/contracts/quest-api.md](specs/007-quest-api/contracts/quest-api.md)).
De Quest koppelt met de koppelcode van de organisatie (`POST /api/quest/v1/link`) en stuurt die
code daarna bij elk verzoek mee als `Authorization: Bearer <koppelcode>`. Er zijn geen cookies,
geen sessie en geen extra `.env`-instellingen.

De organisatie ziet de koppelcode in het CMS onder "Quest koppelen". Een nieuwe koppelcode maken
sluit meteen alle Quests af die de oude code gebruiken; die moeten opnieuw gekoppeld worden.
Video's levert nginx via `X-Accel-Redirect`; de API controleert alleen de toegang.

Per cursus geeft de API een `thumbnailUrl`, en `GET /api/quest/v1/courses/:courseId/thumbnail`
levert die afbeelding: de thumbnail van de eerste video in de live versie, ook via
`X-Accel-Redirect` (specs/008). Daarvoor is geen nieuwe map en geen `.env`-instelling nodig; de
thumbnails staan al bij de video's.

## Klassikale les

Een docent start een klassikale les op de Quest; het schoolscherm (`/classroom/<id>` in het CMS)
en de telefoons van de klas (`/join/<code>`) volgen live via server-sent events (specs/017). Een
lopende les staat alleen in het geheugen van de API, niet in de database: een herstart van de API
beëindigt alle lessen. Instellingen in `.env` (leeg laten geeft de standaard):

| Variabele | Standaard | Betekenis |
| --- | --- | --- |
| `TRUST_PROXY_HOPS` | 1 | aantal proxies vóór de API, zodat de limieten per echt adres tellen; lokaal 1 (nginx), op de VPS 2 (webserver van de VPS plus nginx) |
| `CLASSROOM_MAX_PARTICIPANTS` | 100 | meespelers per les |
| `CLASSROOM_MAX_OPEN_SESSIONS_PER_ORG` | 10 | lessen tegelijk per organisatie |
| `CLASSROOM_STARTS_PER_HOUR_PER_ORG` | 30 | nieuwe lessen per uur per organisatie |
| `CLASSROOM_JOINS_PER_MINUTE_PER_IP` | 150 | keer meedoen per minuut per adres |
| `CLASSROOM_BAD_CODES_PER_MINUTE_PER_IP` | 20 | verkeerde codes per minuut per adres |
| `CLASSROOM_VOTES_PER_MINUTE` | 20 | stemmen per minuut per meespeler |
| `CLASSROOM_QUEST_IDLE_MINUTES` | 15 | de les stopt na zoveel minuten zonder contact met de Quest |
| `CLASSROOM_MAX_HOURS` | 3 | de les stopt na zoveel uur |

## Productie

Volledige uitleg, besluiten en het draaiboek voor de VPS: `docs/deployment-vps.md`.

Op de VPS (lifeguard.interactievetechnologie.nl) staat een eigen webserver (LiteSpeed) vóór de app: die doet HTTPS met het
certificaat en stuurt alles als gewone http door naar de `web`-container. Daarvoor is er een
tweede nginx-config, `nginx/default.prod.conf`: één blok op poort 80, zonder certificaat en
zonder doorsturen naar https, verder gelijk aan `nginx/default.conf`. Houd de `location`-blokken
van beide bestanden gelijk.

Releases gaan automatisch: elke merge naar `main` waarbij de CI slaagt, wordt een nieuwe versie
(`vA.B.C`). De CI-job **Release** bouwt beide images, zet ze op GHCR en zet de git-tag. Standaard
gaat C één omhoog; `#minor` of `#major` in de titel van de pull request verhoogt B of A. Zie
`docs/ci.md`, "Releases". Met de hand de web-image voor de VPS bouwen:

```bash
docker build -f frontend/Dockerfile --build-arg NGINX_CONF=default.prod.conf -t <image>:<versie> .
```

Zonder `--build-arg` krijgt de image `default.conf` (lokaal en in de CI-jobs voor build en tests). De webserver van de VPS
moet minstens dezelfde limieten toestaan als `default.prod.conf`: headers tot 32 KB, verzoeken
tot 40 MB op het uploadpad en time-outs van 300 seconden.

### Op de VPS

Op de VPS staan alleen `docker-compose.prod.yml` en een ingevulde `.env` (kopie van
`.env.prod.example`), geen code. Het compose-bestand bouwt niets: het haalt de images
`lifeguard-cms-api` en `lifeguard-cms-web` van GHCR en start ze. Er is geen database-container:
de API verbindt met de MariaDB die op de VPS zelf geïnstalleerd is (`DB_HOST=host.docker.internal`).

Eenmalig:

1. In MariaDB een database en gebruiker aanmaken. Containers verbinden vanuit het Docker-netwerk
   (meestal een `172.`-adres), en MariaDB moet daarop luisteren (`bind-address`, niet alleen
   `127.0.0.1`):

   ```sql
   CREATE DATABASE cms CHARACTER SET utf8mb4;
   CREATE USER 'cms'@'172.%' IDENTIFIED BY '<lang wachtwoord>';
   GRANT ALL PRIVILEGES ON cms.* TO 'cms'@'172.%';
   ```

2. Mappen aanmaken voor logo's en video's (bijvoorbeeld `/srv/lifeguard/logos` en
   `/srv/lifeguard/videos`) en `.env` invullen.
3. Inloggen bij GHCR met een token met `read:packages`:
   `docker login ghcr.io -u <gebruikersnaam>`.
4. Starten, de tabellen aanmaken en de eerste beheerder aanmaken:

   ```bash
   docker compose -f docker-compose.prod.yml pull
   docker compose -f docker-compose.prod.yml up -d
   docker compose -f docker-compose.prod.yml exec api npx knex migrate:latest
   docker compose -f docker-compose.prod.yml exec api node scripts/create-admin.js beheer
   ```

5. In de webserver van de VPS `lifeguard.interactievetechnologie.nl` doorsturen naar
   `http://127.0.0.1:<CMS_HTTP_PORT>`, met de limieten hierboven.

Een nieuwe versie (het nummer staat op GitHub bij **Tags**): `CMS_VERSION` in `.env` aanpassen, daarna `pull`, `up -d` en
`exec api npx knex migrate:latest` (voert alleen nieuwe migraties uit). Logo's, video's en de
database staan buiten de containers en blijven bewaard.

Zonder webserver ervoor (eigen certificaat in de `web`-container):

- Gebruik een echt TLS-certificaat (bijvoorbeeld Let's Encrypt) in plaats van
  `nginx/dev-cert.sh`; zet `server.crt` en `server.key` in `nginx/certs/`.
- Houd `COOKIE_SECURE=true`.
- Database, logo's en video's staan in de Docker-volumes `db-data`, `logos` en `videos`;
  maak daar back-ups van. Houd de vrije schijfruimte in de gaten: uploads worden geweigerd als
  er minder dan `VIDEO_MIN_FREE_SPACE_GB` zou overblijven.
