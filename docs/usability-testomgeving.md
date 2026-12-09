# Usability-testomgeving

Een aparte kopie van het CMS voor usability tests, met een vaste begintoestand die met één
commando terug te zetten is. De ontwikkelomgeving blijft er helemaal buiten.

## Hoe de scheiding werkt

- De testomgeving draait als apart Docker Compose-project met de naam `usability`. Daardoor
  krijgt ze eigen containers, een eigen netwerk en eigen opslag: `usability_db-data` (database),
  `usability_logos` (logo's) en `usability_videos` (video's en thumbnails). De
  ontwikkelomgeving gebruikt `contentmanagementsysteem_db-data` enz.; die worden nooit geraakt.
- In `docker-compose.yml` staat geen vaste `container_name` en alle opslag is een *named
  volume* (geen map in het project). Daarom is de projectnaam genoeg voor de scheiding.
- Alleen de poorten zouden botsen (beide willen 80 en 443). `docker-compose.usability.yml`
  zet de testomgeving daarom op **https://localhost:8443**. Dev en test kunnen tegelijk draaien.
- De app-versie ligt vast: de images worden één keer gebouwd. Code die je daarna wijzigt,
  komt pas in de testomgeving met `start-test.bat --build` (of `klaarzetten-test.bat`).

## De scripts

Alle scripts staan in de hoofdmap van het project en kunnen met een dubbelklik of vanuit een
opdrachtprompt worden gestart.

| Script | Wat het doet |
| --- | --- |
| `start-test.bat` | Start de testomgeving en werkt de databasestructuur bij als dat nodig is. Met `--build` komt de huidige code erin. |
| `stop-test.bat` | Stopt de testomgeving; alle gegevens blijven bewaard. |
| `klaarzetten-test.bat` | Wist de testomgeving (niet de snapshots), bouwt de app met de huidige code, maakt het beheeraccount `beheer` (je typt het wachtwoord twee keer) en vult de begintoestand met `backend/scripts/seed-usability-test.js` (zie hieronder). |
| `snapshot-test.bat` | Legt de huidige toestand vast als nieuwe snapshot (`snapshot-test.bat start`; zonder naam kiest hij `v1`, `v2`, …). |
| `reset-test.bat` | Zet de testomgeving terug naar een snapshot (`reset-test.bat start /y`). |
| `verify-test.bat` | Controleert of de testomgeving exact gelijk is aan de actieve snapshot. |

### klaarzetten-test.bat (alles opnieuw)

1. Vraagt ter bevestiging J/N.
2. Gooit de testomgeving weg (`docker compose -p usability down -v`): containers, database,
   logo's en video's. De snapshots in `snapshots-usability\` blijven.
3. Bouwt de app met de huidige code, start hem en maakt de database aan.
4. Maakt het beheeraccount `beheer`; je typt het wachtwoord twee keer (je ziet niets verschijnen).
5. Vult de begintoestand (zie "Begintoestand december 2026"), via dezelfde code als het CMS zelf.

Alleen nodig als je helemaal opnieuw wilt beginnen, bijvoorbeeld na nieuwe code met een
databasemigratie. Daarna moet je de eigen cursussen opnieuw maken en de snapshots `start` en
`reserve` opnieuw maken (met een nieuwe naam, want een bestaande snapshot wordt nooit overschreven).

### snapshot-test.bat (een momentopname maken)

1. Zet de app even stil, zodat er tijdens het kopiëren niets verandert.
2. Schrijft de hele database weg naar een tekstbestand (`database.sql`): alle accounts,
   organisaties, video-gegevens, cursussen met vragen en antwoorden, huisstijl en het actielog.
   Inlogsessies worden bewust niet bewaard.
3. Pakt alle geüploade logo's in één bestand in (`logos.tar`).
4. Pakt alle video's en thumbnails in één bestand in (`videos.tar`). Half afgemaakte uploads
   horen niet bij de begintoestand en worden overgeslagen.
5. Start de app weer en onthoudt deze snapshot als de *actieve* snapshot.

Elke snapshot staat in `snapshots-usability\snapshot-<naam>\`. Een bestaande naam wordt nooit
overschreven, zodat je altijd terug kunt naar een eerdere toestand.

### reset-test.bat (terugzetten)

1. Vraagt ter bevestiging J/N (overslaan met `/y`).
2. Zet de app even stil.
3. Gooit de database van de testomgeving helemaal weg en bouwt hem opnieuw op uit
   `database.sql`. Alles wat een tester heeft aangemaakt, gewijzigd of verwijderd is daarna
   weer zoals in de snapshot.
4. Maakt de opslag voor logo's en video's helemaal leeg en zet de bestanden uit de snapshot
   terug. Een logo of video die de tester heeft geüpload, is daarna weg; een verwijderde
   video is terug.
5. Start de app weer. De gekozen snapshot wordt de actieve snapshot.

Noem altijd de naam (`reset-test.bat start /y`): na `reset-test.bat reserve` is `reserve` de
actieve snapshot, en zonder naam zou de volgende reset die terugzetten.

### verify-test.bat (controleren)

Maakt een nieuwe database-dump en vergelijkt die byte voor byte met de dump in de snapshot.
Van elk logo-, video- en thumbnailbestand berekent het een vingerafdruk (MD5) en vergelijkt
die met de bestanden in de snapshot. Uitkomst: "identiek" of een lijst met verschillen.

## Gemeten

- Snapshot maken: ongeveer 5–9 seconden (meer met grote echte video's).
- Reset naar `start` (met de echte video's, ±670 MB): 12 seconden.
- Na een reset is iedereen uitgelogd. Een open tabblad toont bij de volgende actie
  "Je sessie is verlopen. Log opnieuw in."; de tester moet dus opnieuw inloggen.

## Begintoestand december 2026 (CMS → VR → beheer)

Voor de test in drie delen: de tester maakt in het CMS een cursus, speelt die op de Quest, en doet
daarna een paar dingen als beheerder. De wachtwoorden zijn testwaarden voor deze laptop en staan
in het testplan.

| Organisatie | Code | Inhoud |
| --- | --- | --- |
| **Yonder kopgroep** | `YONDER-KOPGROEP` | Organisatie van de tester; geen video's of cursussen |
| Zwembad Veenendaal | `ZWEMBAD-VEENENDAAL` | 2 cursussen, 10 video's (taak 1.6: hiermee deelt de tester) |
| Zwembad Oosterhout | `ZWEMBAD-OOSTERHOUT` | 2 cursussen, 9 video's |
| Zwemschool Spetter | `ZWEMSCHOOL-SPETTER` | 1 cursus, 6 video's |
| Reddingsbrigade Kustwacht Zuid | `REDDINGSBRIGADE-KUSTWACHT-ZUID` | 2 cursussen (één plat), 9 video's |
| ROC Sport en Bewegen | `ROC-SPORT-EN-BEWEGEN` | 1 cursus, 6 video's |
| Zwembad De Hoven | `ZWEMBAD-DE-HOVEN` | 2 cursussen, 9 video's, plus de echte cursus **Kinderen in het grote bad** (taak 1.5) |

- Alle cursussen en video's van de andere organisaties zijn gepubliceerd en "Algemeen beschikbaar".
- De cursussen uit het vulscript: startvideo → vraag met drie antwoorden (het eerste goed, met
  feedback) → per antwoord een eindvideo. Die video's spelen niet af; de thumbnails zijn gekleurde
  vlakken. Alleen "Kinderen in het grote bad" heeft echte video's.

### Snapshots

| Snapshot | Wat erin staat | Wanneer gebruiken |
| --- | --- | --- |
| `start` | De begintoestand hierboven | Vóór elke tester: `reset-test.bat start /y` |
| `reserve` | Als `start`, plus bij Yonder kopgroep de video's en de gepubliceerde cursus "Gevaren rondom het zwembad" (alleen eigen organisatie), dus de toestand na taak 1.4 | Loopt een tester vast bij taak 1.2–1.4: `reset-test.bat reserve /y`, tester logt opnieuw in en gaat verder met 1.5 |
| `gevuld` | Alleen wat het vulscript maakt, zonder "Kinderen in het grote bad" | Als je de eigen cursussen opnieuw wilt maken |

Een reservecursus bij een andere organisatie werkt niet: overnemen geeft een cursus die je niet
kunt wijzigen, en een aangepaste kopie kan niet gedeeld worden (spec 011 FR-013), dus taak 1.6 en
1.7 lukken dan niet. Daarom is de reserve een snapshot.

## Werkwijze tijdens het onderzoek

Vóór de testdag (gedaan op 08-12-2026):

1. `klaarzetten-test.bat`.
2. Als Zwembad De Hoven de cursus "Kinderen in het grote bad" maken en publiceren (algemeen beschikbaar).
3. `snapshot-test.bat start`.
4. Als Yonder kopgroep taak 1.2–1.4 zelf doen, dan `snapshot-test.bat reserve`.
5. `reset-test.bat start /y`.

Op de testdag:

1. Docker Desktop starten, dan `start-test.bat` (niet `klaarzetten-test.bat`: die wist alles).
2. `reset-test.bat start /y`.
3. Quest met USB aansluiten en `adb reverse tcp:8443 tcp:8443`.

Per tester:

1. `reset-test.bat start /y`.
2. Browser opschonen (zie hieronder) en het inlogscherm `https://localhost:8443/login` klaarzetten.
3. Quest: `adb shell pm clear com.Futureslab.LifeGuardVRDEV` (koppeling en downloads weg), en met
   `adb reverse --list` controleren dat `tcp:8443 tcp:8443` er nog staat.

Midden in een test vastgelopen bij taak 1.2–1.4: `reset-test.bat reserve /y`, de tester logt
opnieuw in.

Quest: Development Build met `ServerSettings.Local` naar `https://localhost:8443` en de vingerafdruk
van `nginx/certs/server.crt` (dezelfde als voor de ontwikkelomgeving). Op de Quest is `localhost` de
bril zelf, dus de poort gaat met `adb reverse tcp:8443 tcp:8443` naar de laptop. Het enige verschil
met het normale ontwikkelen is de poort: daar is het `adb reverse tcp:443 tcp:443`. De doorsturing
werkt alleen zolang de Quest met USB aan de laptop zit; na loskoppelen of een herstart van de bril
het commando opnieuw uitvoeren.

## Wat de reset níet terugzet

- **De browser.** De cursuseditor onthoudt de gekozen weergave in de browser
  (`localStorage`), en de browser kan ingevulde formulieren en wachtwoorden onthouden. Gebruik
  een apart browserprofiel voor de test en wis tussen testers de sitegegevens van
  `localhost:8443` (of het hele profiel). Accepteer de certificaatwaarschuwing vooraf in dat
  profiel, zodat de tester die niet ziet.
- **De bestanden op het bureaublad** die de tester zelf uploadt (die staan buiten de app).
- **De Quest.** Koppeling en gedownloade cursussen blijven op de bril staan; wis ze met
  `adb shell pm clear com.Futureslab.LifeGuardVRDEV`.
- **De app-code.** Als je na het maken van een snapshot nieuwe code met een databasemigratie
  in de testomgeving zet, past de oude snapshot daar niet meer bij. Maak dan een nieuwe
  snapshot.

Let op: cookies van `localhost` worden door browsers niet per poort gescheiden. Ben je in
hetzelfde browserprofiel ook in de ontwikkelomgeving (https://localhost) ingelogd, dan
verdringen die sessies elkaar. Ook daarom een apart browserprofiel.
