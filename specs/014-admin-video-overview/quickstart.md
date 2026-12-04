# Quickstart: videobeheer door de beheerder valideren

Zie [contracts/api.md](contracts/api.md), [contracts/ui.md](contracts/ui.md) en
[data-model.md](data-model.md) voor de details; hier staat alleen hoe je controleert dat het werkt.

## Voorbereiding

- De testomgeving draait zoals bij eerdere features (`start-test.bat`, of `docker compose up`); de
  migratie `20261204000001_admin_action_log_video_actions.js` draait mee.
- Een beheerder (`maak-beheerder-test.bat`) en video's (`vul-videos-test.bat`).
- Drie organisaties A, B en C. A heeft minstens:
  - video **V1**, algemeen beschikbaar, in een gepubliceerde cursus van A én in een cursus van B
    (via de videobibliotheek of via een overgenomen cursus, specs 009–011);
  - video **V2**, in geen enkele cursus;
  - video **V3**, in een cursus van A; daarna door A verwijderd (blijft op de server);
  - een platte video (spec 012).
- Organisatie C wordt door de beheerder verwijderd nadat zij één video heeft geüpload (**V4**).

## Automatische tests

```powershell
cd backend; npm test
```

```powershell
cd frontend; npm test
```

```powershell
cd e2e; npx playwright test tests/014-admin-video-overview
```

| Test | Bewijst |
| --- | --- |
| integratie `adminVideosList.test.js` (nieuw) | alle actieve video's van alle organisaties, ook van verwijderde organisaties; `deletedHeldVideos` alleen verwijderde video's met een verwijzing; volgorde (FR-002, FR-020) |
| integratie `adminVideosUsage.test.js` (nieuw) | `courseCount`: concept, live versie, gekozen versie van een verwijzing tellen; oude versie, verwijderde cursus en verwijzing van een verwijderde organisatie niet; één cursus telt één keer; cursuslijst en labels voor een verwijderde video (FR-004, FR-007, FR-022) |
| integratie `adminVideosUpdate.test.js` (nieuw) | zelfde gevallen en meldingen als `videoUpdate`-tests van spec 003 (naam, beschrijving, beschikbaarheid, selectief zonder/met eigenaar); 404 bij verwijderde video; logregel alleen bij echte verandering, met `organisationId` = eigenaar (FR-009, FR-009a, FR-013, FR-014) |
| integratie `adminVideosDelete.test.js` (nieuw) | zacht verwijderd; daarna weg uit bibliotheek van elke organisatie; opruimtaak gedraagt zich als bij de eigenaar; logregel `videoDelete` met `courseCount`; tweede keer 404 (FR-010, FR-011) |
| integratie `adminVideosStorage.test.js` (nieuw) | `status` `ok`/`low`/`full` op de grenzen (met een nagebootste `statfs`); `storage: null` bij een fout terwijl de lijsten er zijn (FR-015 – FR-017) |
| integratie `adminVideosIsolation.test.js` (nieuw) | elke route: zonder sessie 401, met organisatiesessie 403; routes van organisaties ongewijzigd (FR-018, FR-019, SC-006) |
| integratie `adminVideosPerformance.test.js` (nieuw) | 500 video's en 200 cursussen: `GET /api/admin/videos` binnen 1 seconde (SC-003, ruim onder de 3 seconden) |
| integratie bestaande `videoUpdate`/`videoDelete`-tests (spec 003) | de gedeelde kern verandert niets voor organisaties (SC-004) |
| unit `frontend/tests/admin-video-filters.test.js` (nieuw) | zoeken, filters, sorteren en de schakelaar samen (FR-005, FR-006) |
| unit `frontend/tests/admin-video-dialog.test.js` (nieuw) | wijzigen met de organisaties zonder de eigenaar, bevestiging bij beperken, verwijdertekst bij 0/1/meer cursussen, 404, geen knoppen bij een verwijderde video (FR-009a, FR-010, FR-014, FR-023) |
| e2e `014-admin-video-overview/admin-video-overview.spec.js` | US1 en US3 in de browser: overzicht, filters, venster, schakelaar, opslagruimte |
| e2e `014-admin-video-overview/admin-video-edit-delete.spec.js` | US2 in de browser: wijzigen, bevestiging bij beperken en verwijderen, logboek |

## Handmatige controle

1. **Overzicht (US1, SC-001)**: log in als beheerder → "Video's". Alle video's van A en B staan
   erin; V4 met "Organisatie verwijderd"; V3 niet. V1 toont "In 2 cursussen", V2 "Niet in gebruik".
   Klik V1: de cursuslijst toont de cursus van A en die van B met hun organisatie. Zoek binnen 30
   seconden een video op een deel van de naam en zie of hij in gebruik is.
2. **Filters**: "Niet in gebruik" toont V2 (en andere ongebruikte); "Plat" toont de platte video;
   eigenaar "A" toont alleen A. "Geen video's gevonden" → "Filters wissen" zet alles terug.
3. **Verwijderd, nog op de server (US1 scenario 7)**: zet de schakelaar aan. V3 staat erin met
   "Verwijderd op <datum>". Het venster toont de uitleg en de cursus van A; geen knoppen behalve
   "Sluiten".
4. **Wijzigen (US2)**: wijzig de naam en beschrijving van V1. Log in als B: de nieuwe naam staat in
   de bibliotheek. Probeer een lege naam en 1001 tekens beschrijving: dezelfde meldingen als bij A.
5. **Beschikbaarheid (US2 scenario 6)**: zet V1 op "Alleen eigen organisatie". De bevestiging noemt
   het aantal organisaties dat toegang verliest. Na "Wijzigen" ziet B de video niet meer in de
   bibliotheek; de cursus van B gedraagt zich zoals wanneer A het zelf had gedaan. Zet hem terug op
   "Algemeen beschikbaar" (geen bevestiging). Bij "Selectief" staat A niet in de lijst.
6. **Verwijderen (US2)**: verwijder V2: bevestiging zonder cursustelling; daarna weg bij A. Verwijder
   een video die in een cursus zit: de bevestiging noemt het aantal; de video staat daarna onder de
   schakelaar "Verwijderd, nog op de server".
7. **Logboek (FR-013)**: "Logboek" toont "Video gewijzigd" en "Video verwijderd" met de eigenaar en
   de details.
8. **Opslagruimte (US3, SC-005)**: vergelijk de getoonde vrije ruimte met `df -h` van het
   videovolume op de server (verschil ≤ 1 GB). Upload een video als A en herlaad: "vrij" is kleiner.
   Zet tijdelijk `VIDEO_MIN_FREE_SPACE_GB` hoger dan de vrije ruimte (API herstarten): de rode
   waarschuwing verschijnt, en een upload van A wordt geweigerd. Zet het terug.
9. **Afscherming (SC-006)**: als organisatie A `/admin/videos` openen → doorgestuurd naar het
   inloggen van de beheerder; `GET /api/admin/videos` met de sessie van A → 403.

## Resultaten handmatige test

Getest op 2026-12-04 in de lokale ontwikkelomgeving.

| # | Resultaat | Opmerking |
| --- | --- | --- |
| 1 | ✅ | Alles duidelijk. "Wijzigen" en "Verwijderen" liever rechts op de kaart in de lijst, zonder eerst het venster te openen → backlog "Videooverzicht beheerder: verbeteringen". "In 2 cursussen" maakt geen onderscheid tussen gepubliceerde cursussen en concepten → zelfde backlogitem |
| 2 | ✅ | Alle filters werken |
| 3 | ✅ | |
| 4 | ✅ | |
| 5 | ✅ | |
| 6 | ✅ | Organisaties zouden een melding moeten krijgen als de beheerder hun video verwijdert → backlog "Beschikbaarheid wijzigen door de beheerder bespreken" |
| 7 | ✅ | Het logboek gebruikt de breedte van het scherm niet; de details lopen onder elkaar → backlog "Videooverzicht beheerder: verbeteringen" |
| 8 | ✅ | |
| 9 | ✅ | |

Na de verbeteringen uit stap 1 en 7 (knoppen op de kaart, gepubliceerd/concept, breder logboek)
opnieuw bekeken op 2026-12-04: werkt goed.
