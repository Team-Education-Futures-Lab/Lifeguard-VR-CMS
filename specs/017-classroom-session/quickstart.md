# Quickstart: klassikale les testen

Valideert de feature van begin tot eind. Details van API en schermen: [contracts/](contracts/);
model en toestanden: [data-model.md](data-model.md).

## Voorwaarden

- De lokale omgeving draait (`docker compose up`, of `start-test.bat`), met een organisatie met een
  gepubliceerde cursus met minstens twee vragen (de seed van de e2e-tests heeft die).
- De koppelcode van die organisatie (pagina "Quest koppelen").
- Twee telefoons op hetzelfde netwerk als de laptop, of twee extra browservensters (één privé).

## Geautomatiseerd

```powershell
npm --prefix backend test
```

```powershell
npm --prefix frontend test
```

```powershell
npm --prefix frontend run build
```

Verwacht: alle tests groen; de build meldt de grootte van `join` (doel < 60 kB gzip JavaScript).

```powershell
npx --prefix e2e playwright test e2e/tests/017-classroom-session
```

## Handmatig met de nagebootste Quest

De Quest-app kan nog geen klassikale les (FR-11-VR is nog niet gebouwd), dus test met de
nagebootste Quest. Zonder `--course` toont het script de cursussen van de organisatie; zonder
`--version` neemt het de nieuwste versie. Lokaal gebruikt nginx een zelfondertekend certificaat:

```powershell
$env:NODE_TLS_REJECT_UNAUTHORIZED = '0'; node backend/scripts/fake-quest.js --base https://localhost --link-code <KOPPELCODE> --course <ID>
```

Het script speelt de cursus zoals de bril: na "Les starten" vanaf het startonderdeel. Een video
"speelt" 3 s (`--video-seconds` om dat te wijzigen), een vraag gaat open voor de klas en na het
sluiten kies je het antwoord van de speler. De route volgt dat antwoord; aan het eind van de route
beëindigt het script de les. Toetsen: `a`–`d` antwoord van de speler, `p` 40 s geen contact,
`e` les nu beëindigen, Ctrl+C stoppen zonder te beëindigen.

Telefoons: een privévenster op de laptop werkt altijd. Een echte telefoon moet de laptop kunnen
bereiken (zelfde wifi, `https://<IP van de laptop>`, Windows Firewall laat poort 443 door, geen
gastnetwerk dat apparaten van elkaar afschermt). Open dan ook het schoolscherm via dat IP-adres,
anders wijst de QR-code naar `localhost`.

| # | Stap | Verwacht | Spec |
|---|---|---|---|
| Q1 | Script start | Toont sessiecode; status `lobby` | FR-001, FR-030 |
| Q2 | Log in als organisatie, open "Klassikale les" | Direct het schoolscherm: grote QR-code met "Scan de QR-code met je telefoon om mee te doen", kleiner de terugval met de code, 0 meespelers, "Les starten" | FR-010, FR-011 |
| Q3 | Scan de QR-code met een telefoon; typ op de tweede de code op `/join` | Beide "Wacht tot de les begint…"; teller 2 binnen 2 s | US1-3/4 |
| Q4 | Herlaad de pagina op telefoon 1 en open hem in een tweede tabblad | Teller blijft 2 | FR-026 |
| Q5 | Druk "Les starten" | Script meldt `started` binnen 2 s; telefoons "Kijk mee…" zolang de bril een video speelt | FR-006, US1-4a |
| Q6 | Wacht tot het script bij een vraag is | Telefoons: knoppen; schoolscherm: vraag, timer 0:30, "0 van 2", "De speler wacht…" | FR-012, FR-021 |
| Q7 | Stem op telefoon 1; probeer daarna een andere knop | "Je stem is ontvangen"; tweede keuze kan niet; "1 van 2" | FR-023 |
| Q8 | Druk "Stemmen sluiten" | Percentages op alle schermen; script toont `results` | FR-013, FR-032 |
| Q9 | Script: kies `a`–`d` | Goed antwoord, keuze speler en feedback op schermen; telefoon "Jij had het goed!" of niet | FR-013, FR-033 |
| Q10 | Zet stemtijd op 15, open een vraag, wacht | Timer begint bij 0:15 en sluit zelf | FR-014 |
| Q11 | (Alleen geautomatiseerd: het script kiest pas na het sluiten, zoals de bril. Gedekt door `classroomSession.test.js`.) | Antwoord van de speler terwijl de stemming open is sluit het moment eerst | FR-028 |
| Q12 | Druk `p` in het script (40 s geen contact) | Gele balk "De bril heeft geen verbinding"; weg na hervatten | FR-015 |
| Q13 | Speel de route uit tot het einde (of druk `e`) | Schoolscherm: overzicht per vraag; telefoons "De les is afgelopen" | FR-016, US2 |
| Q14 | Herlaad het schoolscherm; typ de oude code op een telefoon | "Deze les is afgelopen."; telefoon "bestaat niet of is afgelopen" | FR-052, US2-3 |
| Q15 | Log in als een andere organisatie; open de URL van het schoolscherm | 404-melding, geen gegevens | FR-010 |
| Q16 | Netwerkweergave van een telefoon tijdens een open vraag | Geen tellingen of keuzes van anderen in de SSE-berichten | FR-012, R12 |
| Q17 | 25× een foute code typen | Na 20 "Te veel pogingen…" | FR-024 |
| Q18 | "Quest koppelen" → "Beeld van de Quest op het schoolscherm" | Uitklapblok met drie delen; link opent in nieuw tabblad | FR-040 |

## Belasting (SC-002, SC-003)

```powershell
node backend/scripts/classroom-load.js --base https://localhost --link-code <KOPPELCODE> --course <ID> --version <NR> --org-cookie "sid=<WAARDE>" --sessions 10 --participants 40
```

`--org-cookie` is de `sid`-cookie van een ingelogde organisatie (de test start de les als docent).
Alle nagebootste telefoons komen van één adres: zet daarom voor de test
`CLASSROOM_JOINS_PER_MINUTE_PER_IP` hoog (bijv. 100000), anders weigert de limiet per adres ze.

Verwacht: per vraagmoment p95 < 2 s van "vraag open" tot ontvangst op alle nagebootste telefoons,
en van "sluiten" tot de uitslag bij de Quest; geen fouten; het CMS (cursuslijst) reageert normaal
tijdens de test.

**Resultaat 2026-12-09 (lokaal, T065):** de API rechtstreeks (zonder nginx) tegen de testdatabase,
één organisatie met een gepubliceerde cursus, drie vraagmomenten per les,
`CLASSROOM_JOINS_PER_MINUTE_PER_IP=100000`.

| Belasting | p95 vraag → telefoon | p95 sluiten → Quest | Fouten | Duur |
|---|---|---|---|---|
| 10 lessen × 40 meespelers | 354 ms | 18 ms | 0 | 5 s |
| 10 lessen × 100 meespelers (maximum) | 648 ms | 69 ms | 0 | 6 s |

Beide ruim onder 2 s. Niet gemeten: de weg via nginx en de webserver van de VPS; dat volgt bij de
productietest (T067).

## Productie (SC-005)

Direct na de deploy (aan de webserver van de VPS hoeft niets te veranderen, research R19): Q1–Q9 en Q13 op
`https://yonder.lifeguardvr.nl` met een iPhone en een Android-telefoon op mobiel internet; zet daarbij
de wifi van één telefoon 5 s uit — de pagina herstelt zich binnen 10 s.

## Opruimen

Niets: na Q13 staat er niets van de sessie in het CMS of de database.
