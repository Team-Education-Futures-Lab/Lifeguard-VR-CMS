# Beveiligingstest LifeGuard VR CMS — lokale aanvalstest

*Uitgevoerd op 4 december 2026 tegen de lokale e2e-omgeving (`https://localhost:9443`).*
*Portfolio-document. Mag naar je portfolio; overweeg of je dit in de gedeelde organisatie-repo wilt zetten.*

## 1. Aanleiding en vraag

De CMS staat nu live op de VPS (`yonder.lifeguardvr.nl`), en daarmee kwam de vraag: *hoe veilig is
de website eigenlijk?* Code scanning via CodeQL kijkt naar de broncode, maar zegt niets over hoe de
draaiende applicatie zich gedraagt: sessies, toegangsrechten, uploads en de headers die de server
meestuurt. Daarom is een tweede soort test nodig — een aanval op de draaiende applicatie zelf.

Dit document beschrijft zo'n test. Het doel was niet om de site plat te leggen, maar om te zien of
een kwaadwillende gebruiker verder kan komen dan de bedoeling is: inloggen forceren, bij de gegevens
van een andere organisatie komen, of beheerdersfuncties gebruiken zonder beheerder te zijn.

## 2. Reikwijdte en toestemming

- **Getest:** de lokale **e2e-omgeving** op `https://localhost:9443`. Die draait precies dezelfde
  Docker-images (API, nginx, MariaDB) en dezelfde nginx-configuratie als de VPS, maar met een lege
  testdatabase. Zo kon alles getest worden zonder risico voor echte organisaties of echte gegevens.
- **Niet getest:** de live VPS zelf. Dat vraagt eerst schriftelijke toestemming van de eigenaar van
  de server en de opdrachtgever, en een afgesproken moment. Een deel van de aanbevelingen hieronder
  (HSTS, TLS) kan alleen op de live buitenste webserver gecontroleerd worden.
- **Methode:** handmatige verzoeken met `curl` en directe database-controles, gericht op de
  bekende categorieën kwetsbaarheden (OWASP Top 10): authenticatie, toegangscontrole, injectie,
  foutieve configuratie en informatielekken.

Een beveiligingstest hoort alleen op je eigen systeem en met toestemming. Deze test voldeed daaraan:
het is onze eigen applicatie, in een geïsoleerde testomgeving.

## 3. Aanpak in het kort

Ik heb de testomgeving opgestart, twee organisaties aangemaakt (A en B) en een testbeheerder, en
daarna geprobeerd de grenzen te overschrijden. De rode draad: *wat gebeurt er als organisatie A
probeert te doen wat alleen B of de beheerder mag?* Elke poging is gemeten op de statuscode van de
server en, waar nodig, gecontroleerd in de database of er echt iets veranderd was.

## 4. Wat is getest en wat kwam eruit

### 4.1 Authenticatie (inloggen)

| Test | Resultaat |
| --- | --- |
| Wachtwoord-opslag | **argon2id** — een sterk, traag hash-algoritme dat juist bedoeld is tegen kraken. |
| 30 foute inlogpogingen achter elkaar | Allemaal geweigerd (401); daarna werkt het juiste wachtwoord gewoon. **Geen blokkade** na X pogingen (bewuste keuze, FR-018). |
| Bestaat de organisatiecode of niet? | De reactietijd is in beide gevallen gelijk (±123 ms) en de foutmelding is altijd dezelfde algemene tekst. Een aanvaller kan dus **niet raden** welke accounts bestaan. |
| Sessie na opnieuw inloggen | Bij elke login krijgt de gebruiker een nieuw, willekeurig sessietoken en wordt het oude verwijderd. Beschermt tegen *session fixation*. |

**Oordeel:** sterk, met één aandachtspunt. Omdat er geen limiet op inlogpogingen zit, is een
brute-force- of password-spraying-aanval in principe mogelijk. Argon2 is traag en remt dat flink af,
maar op de live site is een extra rem verstandig (zie bevinding F2).

### 4.2 Toegangscontrole tussen organisaties (het belangrijkste)

Organisatie A kreeg een eigen sessie en probeerde bij de video's en cursussen van B te komen.

| Poging van A | Verwacht | Resultaat |
| --- | --- | --- |
| Privévideo van B oplijsten | niet zichtbaar | Alleen B's *publieke* video verschijnt; de privévideo niet. ✅ |
| Privévideo van B direct openen (`GET /videos/1`) | geweigerd | **404** ✅ |
| Thumbnail van B's privévideo | geweigerd | **404** ✅ |
| Naam van B's privévideo wijzigen | geweigerd | **404**; in de database onveranderd ✅ |
| B's privévideo verwijderen | geweigerd | **404**; niet verwijderd ✅ |
| B's *publieke* video wijzigen/verwijderen | geweigerd | **403** ✅ |
| B's cursus lezen / verwijderen / publiceren | geweigerd | **404** ✅ |
| Beheerdersroutes (`/admin/videos`, `/admin/organisations`, `/admin/action-log`) | geweigerd | **403** ✅ |
| B's privévideo wijzigen via de beheerdersroute | geweigerd | **403** ✅ |

**Oordeel:** uitstekend. De scheiding tussen organisaties en tussen organisatie en beheerder is
overal dicht. Mooi detail: een privévideo geeft **404** (de server verraadt niet eens dát hij
bestaat), terwijl een zichtbare publieke video die niet van jou is **403** geeft. Dat is precies de
juiste keuze.

### 4.3 Injectie (SQL en XSS)

| Test | Resultaat |
| --- | --- |
| SQL-injectie via een cursusnaam (`A'); DROP TABLE Video;--`) | De tekst wordt als gewone tekst opgeslagen; de tabel blijft bestaan; de payload komt letterlijk terug. **Geen SQL-injectie** (de database-laag parametriseert alles). |
| Opgeslagen XSS (`<img src=x onerror=...>` in een naam) | De frontend gebruikt nergens `v-html`; Vue zet alle tekst automatisch om naar onschadelijke tekst. **Niet uit te buiten.** |
| CSRF (schrijfverzoek zonder de eigen header) | **403** zonder de header `X-Requested-With: cms`, 204 ermee. Samen met `SameSite=Strict`-cookies blokkeert dit verzoeken vanaf andere websites. |

### 4.4 Uploads en bestandslevering

| Test | Resultaat |
| --- | --- |
| Path traversal (`/media/logos/../../etc/passwd`) | Geen bestand buiten de map. Letterlijk verstuurde `../../` wordt door nginx geweigerd (**400**); de "200"-antwoorden bleken de gewone webpagina, niet een systeembestand. |
| Rare id's in de URL (`1 OR 1=1`, `../1`) | **404** — id's worden met een strak patroon gecontroleerd. |
| Levering van video's | Bestanden gaan via een interne nginx-route (`X-Accel-Redirect`) die pas vrijgegeven wordt ná de toegangscontrole; de opslagsleutel wordt tegen een vast patroon gecontroleerd. |

> **Let op — veelgemaakte fout vermeden:** `/media/logos/../../etc/passwd` gaf eerst een `200 OK`.
> Dat lijkt op een lek, maar de inhoud was de gewone webpagina (een single-page app geeft op elk
> onbekend pad `index.html` terug). Door de *inhoud* te bekijken in plaats van alleen de statuscode
> bleek het een valse melding. Dit is precies waarom je bij een beveiligingstest altijd moet
> controleren wát er terugkomt.

### 4.5 Foutafhandeling en informatielekken

| Test | Resultaat |
| --- | --- |
| Kapotte JSON, onbekende route, te grote body | Allemaal een **algemene** foutmelding, geen stacktraces of interne details; de body-limiet (100 KB) wordt afgedwongen (400). |
| Sessiecookie | `HttpOnly`, `Secure` én `SameSite=Strict` — alle drie aanwezig. JavaScript kan het cookie niet lezen en het reist niet mee naar andere sites. |

## 5. Bevindingen en aanbevelingen

De applicatielogica is goed op orde. De punten die overblijven, gaan over *hardening* (extra lagen)
en over de buitenste webserver van de VPS.

| # | Ernst | Bevinding | Aanbeveling |
| --- | --- | --- | --- |
| **F1** | **Middel** | Op de app- en API-antwoorden staan geen beveiligingsheaders: geen `X-Frame-Options` (de site is in een iframe te vangen → *clickjacking*), geen `Content-Security-Policy`, geen `X-Content-Type-Options`, geen `Referrer-Policy`. | Voeg deze headers toe in het nginx-`server`-blok (of op de buitenste VPS-webserver): minimaal `X-Frame-Options: DENY` (of CSP `frame-ancestors 'none'`), `X-Content-Type-Options: nosniff` en een `Content-Security-Policy`. |
| **F2** | Laag | Geen limiet op inlogpogingen (bewuste keuze FR-018). Brute force wordt alleen door argon2 afgeremd. | Op de live site een snelheidslimiet per IP op `/api/auth/*` (bijv. op de buitenste webserver), of een oplopende vertraging na meerdere mislukkingen. |
| **F3** | Laag/info | HSTS en de TLS-instellingen konden lokaal niet getest worden; die horen op de buitenste VPS-webserver. | Controleer op de live site (stap 3, of met SSL Labs): `Strict-Transport-Security` aan, alleen TLS 1.2/1.3, geen zwakke ciphers. |
| **F4** | Info | nginx stuurt `Server: nginx/1.30.6` mee en lekt zo de exacte versie. | `server_tokens off;` in de nginx-config. |
| **F5** | Info | De Quest-koppelcode is een "bearer"-geheim: wie hem heeft, kan de gepubliceerde cursussen van die organisatie op een bril zetten. Dit is zo bedoeld. | De code geheim houden; overweeg een knop om hem opnieuw te genereren als hij gelekt is. |

## 6. Conclusie

De kern van de applicatie — inloggen, de scheiding tussen organisaties, de scheiding tussen
organisatie en beheerder, en de bescherming tegen injectie — is **goed beveiligd**. Alle pogingen om
bij andermans gegevens te komen of beheerder te spelen werden correct geweigerd, en de database bleef
onaangetast. De resterende punten zijn verbeteringen in de verdediging-in-de-diepte (vooral de
ontbrekende beveiligingsheaders, F1) en controles die op de live buitenste webserver horen (F2, F3).

**Vervolg:** F1 en F4 zijn kleine aanpassingen in de nginx-config die ik kan doorvoeren. F2 en F3
vragen een afspraak over de live VPS en toestemming voor stap 3 (een lichte, gerichte test op de
live site).

## 7. Wat ik hiervan geleerd heb

- **Statuscodes alleen zeggen niet genoeg.** De "valse LFI" (4.4) liet zien dat een `200 OK` niet
  automatisch een lek is; je moet de inhoud bekijken. Andersom is een `404` soms juist goed nieuws.
- **Het verschil tussen 403 en 404 is een keuze.** De CMS gebruikt 404 om het bestáán van
  andermans privévideo te verbergen en 403 voor iets wat je wel mag zien maar niet bewerken. Dat is
  een bewuste, nette ontwerpkeuze.
- **Veilige standaardkeuzes doen veel werk.** Geen `v-html` gebruiken en een database-laag die
  parametriseert, maken hele categorieën aanvallen (XSS, SQL-injectie) onmogelijk zonder dat je er
  per geval over na hoeft te denken.
- **Een test in een kopie van productie is goud waard.** Omdat de e2e-omgeving dezelfde images en
  nginx-config draait als de VPS, gelden de meeste conclusies ook voor de live site — zonder dat ik
  echte gegevens hoefde te raken.
