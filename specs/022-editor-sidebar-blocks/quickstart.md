# Quickstart: Sidebar en blokken van de cursuseditor

**Contract**: [contracts/ui.md](contracts/ui.md) | **Data**: [data-model.md](data-model.md)

## Voorbereiding

- De omgeving draait zoals in `README.md`, met een organisatie die minstens één eigen video heeft.
- Er is een cursus met twee videoblokken, een vraagblok met vier antwoorden en één video met een lange naam.
- Eén vraagblok heeft opgeslagen feedback. Zet die via de API, of met de editor vóór deze wijziging.
- Testvideo's staan in `backend/tests/fixtures/videos/`: `valid-512x256.mp4` is geldig, `corrupt.mp4` niet.

## Automatische tests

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

Verwacht: alles slaagt. De nieuwe e2e-tests staan in `e2e/tests/022-editor-sidebar-blocks/`.

## Handmatige controle

| # | Doe dit | Verwacht |
|---|---------|----------|
| 1 | Open het vraagblok | Goed antwoord groen met vinkje, de andere rood met kruisje; geen feedbackveld |
| 2 | Klik op het rondje van antwoord C | Sidebar en canvas tonen meteen C als goed |
| 3 | Klik in de tekst van antwoord A en typ | C blijft goed |
| 4 | Sla op en bekijk de vraag in de klassikale les | De oude feedback staat er nog |
| 5 | Open "Gaat naar" onder antwoord A | Grote regels met gekleurd icoon en naam; lange naam eindigt op "…" en is bij aanwijzen volledig |
| 6 | Kies "Geen volgend onderdeel" | De lijn verdwijnt meteen |
| 7 | Open een leeg videoblok en klik op de uploadknop | Bestandskiezer en daarna hetzelfde venster als in de videobibliotheek |
| 8 | Druk in dat venster op Escape | Alleen het venster sluit; het blok en de sidebar blijven |
| 9 | Upload de geldige video en open intussen een ander videoblok | Voortgang staat in beide lijsten; de video is nog niet te kiezen |
| 10 | Wacht tot de upload klaar is | De video is te kiezen zonder verversen en staat nog niet in het blok |
| 11 | Zet het netwerk even uit tijdens een upload | "Verbinding verbroken, opnieuw proberen…", daarna gaat hij verder |
| 12 | Laat de server een video weigeren | Oorzaak staat in de lijst tot je op "Sluiten" klikt |
| 13 | Trek een lijn van een videoblok naar een lege plek | Alleen "Nieuw videoblok" en "Nieuw vraagblok" |
| 14 | Kies er een | Het plusje onder het eerste blok verdwijnt; "Ongedaan maken" brengt het terug |
| 15 | Trek een lijn rechtstreeks naar een bestaand blok | Verbonden, zonder keuzemenu |
| 16 | Klik op een blok terwijl je de muis iets beweegt | De sidebar van dat blok opent |
| 17 | Doe 1, 2, 5 tot en met 7 en 10 met alleen het toetsenbord | Alles lukt, de focus is steeds zichtbaar |
| 18 | Kies een rode en daarna een groene huisstijl | Bloktypes en antwoorden blijven te herkennen aan icoon en teken |
| 19 | Bekijk alles op 1024 px breed, met een lopende upload | Niets valt buiten de sidebar; "Verwijderen" is te bereiken |

Bij stap 12 vangt het uploadvenster een bekend slecht bestand al af. De e2e-test bootst daarom het antwoord van de server na.

SC-001 tot en met SC-004 vragen een nieuwe usabilitytest met minstens 5 docenten; die valt buiten deze controle.
