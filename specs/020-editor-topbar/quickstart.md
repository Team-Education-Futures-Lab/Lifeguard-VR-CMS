# Quickstart: Duidelijke topbar in de cursuseditor

**Contracten**: [contracts/ui.md](contracts/ui.md), [contracts/api.md](contracts/api.md) |
**Data**: [data-model.md](data-model.md)

## Voorbereiding

- De omgeving draait zoals in `README.md`, met organisaties A en B en een video bij A.
- `private.svg`, `selective.svg` en `public.svg` staan in `frontend/src/assets/availability/`.
- Organisatie A heeft een huisstijl met een opvallende kleur (bijvoorbeeld rood).

## Automatische tests

Frontend, lint en backend hangen niet van elkaar af en kunnen tegelijk lopen, elk in een eigen terminal:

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

Verwacht: alles slaagt. De nieuwe e2e-tests staan in `e2e/tests/020-editor-topbar/`.

## Handmatige controle

| # | Doe dit | Verwacht |
|---|---------|----------|
| 1 | Open een nieuwe cursus | "Privé" met slot en een groene opslaanknop, ondanks de huisstijl |
| 2 | Klik op de beschikbaarheidsknop en kies Publiek | Dropdown met drie keuzes, geen venster; knop toont "Publiek"; B ziet de cursus nog niet; na herladen staat Publiek er nog |
| 3 | Maak de cursus compleet, sla op en publiceer | Publiek is vooraf ingevuld; daarna ziet B de cursus |
| 4 | Wijzig een vraag en open het menu van de publiceerknop | Zoals nu: "Sla eerst je wijzigingen op", met "Beschikbaarheid wijzigen" en "Onpubliceren" |
| 5 | Kies "Beschikbaarheid wijzigen" in dat menu | Het venster met de drie keuzes |
| 6 | Kies Selectief in de dropdown | Venster om organisaties te kiezen; er staat dat de eigen organisatie altijd toegang houdt |
| 7 | Selecteer een blok en klik op de prullenbak | Tooltip en bevestiging gaan over de hele cursus; annuleren verandert niets |
| 8 | Voeg een lege vraag toe en los die weer op | Rode cirkel met aantal, lijst zonder kop, daarna een vinkje; niets verschuift |
| 9 | Klik rechtsonder op "Canvas ordenen" en druk op Ctrl+Z | Blokken geordend, daarna terug |
| 10 | Vergelijk een titel van 5 en van 255 tekens op 1920 px | De knoppen rechts staan op dezelfde plek |
| 11 | Loop met Tab door de topbar | Elke knop is bereikbaar en heeft een tooltip of tekst |
| 12 | Open een eigen kopie | "Privé" zonder pijltje, met uitleg |
| 13 | Onpubliceer een cursus met Publiek en verwijder hem | Bevestiging zegt niet dat andere organisaties hem nu zien |

SC-001 tot en met SC-003 vragen een nieuwe usabilitytest met minstens 5 docenten; die valt buiten deze controle.
