# Quickstart: Publiceerknop, titelmenu en terugknop

**Contracten**: [contracts/ui.md](contracts/ui.md), [contracts/api.md](contracts/api.md) |
**Data**: [data-model.md](data-model.md)

## Voorbereiding

- De omgeving draait zoals in `README.md`, met organisaties A en B.
- A heeft een complete cursus met video's, een eigen kopie van een cursus van B, en een opvallende huisstijl.

## Automatische tests

Frontend, lint en backend kunnen tegelijk lopen, elk in een eigen terminal:

```powershell
npm --prefix frontend test
```

```powershell
npm --prefix frontend run lint
```

```powershell
npm --prefix backend test
```

Daarna de e2e-tests:

```powershell
npm --prefix e2e run test:local
```

Verwacht: alles slaagt. De nieuwe e2e-tests staan in `e2e/tests/021-publish-title-menu/`.

## Handmatige controle

| # | Doe dit | Verwacht |
|---|---------|----------|
| 1 | Open een cursus die niet gepubliceerd is | Donkere knop "Niet gepubliceerd / Publiceren", zonder pijltje |
| 2 | Wijzig een blok en klik op "Publiceren" | Wijziging opgeslagen, korte bevestiging zonder keuze voor beschikbaarheid |
| 3 | Bevestig | Blauwgroene knop "Alles bijgewerkt / Gepubliceerd"; een klik opent het menu met alleen "Van bril halen" |
| 4 | Wijzig een blok | Meteen oranje "Niet bijgewerkt / Bijwerken" |
| 5 | Klik op "Bijwerken" | Direct een nieuwe versie, geen venster |
| 6 | Klik op de titel, wijzig hem en wacht 2 seconden | "Opgeslagen" in het menu, knop wordt oranje; na herladen staat de titel er nog |
| 7 | Wijzig een blok en daarna de titel, en herlaad zonder op te slaan | De titel is bewaard, de blokwijziging niet |
| 8 | Maak de titel leeg en sluit het menu | Uitleg bij het veld; daarna staat de oude titel er weer |
| 9 | Zet het netwerk uit (ontwikkelaarstools) en wijzig de titel | "Niet opgeslagen"; tekst blijft staan; "Opslaan" is te gebruiken |
| 10 | Wijzig de titel en klik op "Ongedaan maken" | De titel blijft; alleen de laatste blokwijziging gaat terug |
| 11 | Wijzig de beschikbaarheid in het titelmenu | Topbarknop, menu en titelicoon tonen hetzelfde; de publiceerknop verandert niet |
| 12 | Wijzig een blok en klik op "Cursusbibliotheek" | Drie keuzes; probeer ze alle drie, en Escape |
| 13 | Open een eigen kopie en het titelmenu | "Privé" vast, met "Gebaseerd op … van …" |
| 14 | Kies "Van bril halen" en bevestig | Terug naar "Niet gepubliceerd / Publiceren" |
| 15 | Kies "Cursus verwijderen" | Bevestiging over de hele cursus; annuleren verandert niets |
| 16 | Vergelijk een titel van 5 en 255 tekens op 1024 en 1920 px | Eén regel, knoppen direct na de titel, lange titel eindigt op "…", rechts verschuift niets |
| 17 | Doe 2, 6, 11, 12 en 14 met alleen het toetsenbord | Alles lukt en de focus is steeds zichtbaar |

SC-001 tot en met SC-004 vragen een nieuwe usabilitytest met minstens 5 docenten; die valt buiten deze controle.
