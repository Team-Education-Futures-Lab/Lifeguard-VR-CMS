# Quickstart: Verbeteringen na de handmatige controle, deel 2

**Contracten**: [api.md](contracts/api.md), [ui.md](contracts/ui.md) | **Data**: [data-model.md](data-model.md)

## Voorbereiding

- Omgeving bijwerken; je gegevens blijven staan:

  ```powershell
  docker compose up -d --build
  ```

- Organisaties A (jij) en B. B deelt minstens twee Publieke cursussen.
- A heeft een gepubliceerde cursus met een vraagblok en twee videoblokken, met "Alles bijgewerkt".

## Stap 1: tests per onderdeel, tijdens het bouwen

Alleen het onderdeel waaraan gewerkt wordt; welke tests dat zijn, staat in [research.md](research.md) R9. De backendtests hebben de
testdatabase uit `README.md` nodig. Bijvoorbeeld:

```powershell
npm --prefix frontend test -- task-list question-node course-dirty publish-state
```

```powershell
npm --prefix backend test -- courseLibrary
```

```powershell
npm --prefix e2e run test:local -- tests/027-editor-library-improvements
```

## Stap 2: laten zien

De tabel hieronder om het zelf te bekijken op https://localhost, met schermafbeeldingen, en de melding dat de hele testsuite nog niet
gedraaid is. Verwerk de feedback en laat het opnieuw zien tot er geen feedback meer is.

| # | Doe dit | Verwacht | Controle |
|---|---|---|---|
| 1 | Voeg een vraagblok toe en vul de vraag en antwoorden een voor een in | Elke taak krijgt een vinkje; de velden eronder verspringen niet | — |
| 2 | Maak een antwoord weer leeg | Het vinkje gaat weg, op dezelfde regel | — |
| 3 | Voeg een antwoord toe | Geen extra regel in de zijbalk; het aantal in de bovenbalk stijgt | — |
| 4 | Klik op "Opslaan" | De lijst blijft staan en niets verspringt | — |
| 5 | Kies een ander blok en ga terug; kies daarna een taak in de bovenbalk | Beide keren alleen de taken die nog open zijn | — |
| 6 | Klik op "Publiceren" terwijl er nog taken zijn, en sluit het venster | De takenlijst is vernieuwd | — |
| 7 | Verplaats een blok in de gepubliceerde cursus, en kies "Canvas ordenen" | De knop blijft "Alles bijgewerkt"; "Opslaan" is te gebruiken | 5.21 |
| 8 | Sla op en herlaad | Het blok staat op de nieuwe plek; de knop is nog blauwgroen | 5.21 |
| 9 | Wijzig een vraag en klik op "Bijwerken" | Meteen oranje, daarna weer "Alles bijgewerkt" | 5.21, 5.23 |
| 10 | Wijs de titel aan en open het menu | Geen potlood en geen beschikbaarheid; titel wijzigen werkt zoals eerst | 5.25 |
| 11 | Wijzig de beschikbaarheid in de bovenbalk | Werkt zoals eerst; de publiceerknop verandert niet | 5.30 |
| 12 | Open "Gaat naar" in een vraagblok en wijs de laatste regel aan | Het eigen blok staat onderaan, met "Dit is hetzelfde blok" | — |
| 13 | Bekijk een cursus van B op de kaart en in het venster; wijs de naam aan en klik erop | Alleen icoon en naam; volledige naam bij aanwijzen; de lijst filtert op B | — |
| 14 | Neem een cursus van B over en bekijk hem bij "Overgenomen cursussen" | Alleen icoon en naam, op de kaart en in het venster | — |
| 15 | Kies "Aanpassen" en open het titelmenu van de kopie | Alleen icoon en naam van B; "Privé" vast in de bovenbalk; meteen gepubliceerd | 6.10 |
| 16 | Wijs "Privé" aan, op de kaart en in de bovenbalk, en doe het ook met Tab | De uitleg staat er vrijwel meteen; een klik opent geen menu | 6.10, 6.11 |
| 17 | Bekijk de cursus van B in "Publieke cursussen" en open hem | Opvallend label op de kaart; duidelijke melding boven de overneemknop | — |
| 18 | Neem hem opnieuw over | Eén klik; de knop wordt groen op dezelfde plek; op de kaart alleen "Al overgenomen" | — |
| 19 | Verwijder de overgenomen cursus, en daarna de kopie; kijk na elke stap bij "Publieke cursussen" | Eerst het label van de kopie weer; daarna geen label, zonder verversen | — |

## Stap 3: na akkoord

De hele testsuite. Verwacht: alles slaagt.

```powershell
npm --prefix frontend test
```

```powershell
npm --prefix frontend run lint
```

```powershell
npm --prefix backend test
```

```powershell
npm --prefix backend run lint
```

```powershell
npm --prefix e2e run test:local
```

Vink daarna 5.21, 5.25, 6.10 en 6.11 af in `docs/handmatige-controle-ui-specs.md` als de gebruiker ze heeft goedgekeurd. Bevestig ook de
gewijzigde teksten van 5.23 en 5.30, en werk `docs/backlog.md` bij.
