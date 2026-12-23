# Quickstart: Verbeteringen na de handmatige controle, deel 1

**Contracten**: [api.md](contracts/api.md), [ui.md](contracts/ui.md) | **Data**: [data-model.md](data-model.md)

## Voorbereiding

- Omgeving bijwerken; je gegevens blijven staan:

  ```powershell
  docker compose up -d --build
  ```

- Organisaties A (jij), B en C. A heeft minstens vier video's, waarvan één Publieke video die B in een eigen cursus gebruikt en één die
  niemand gebruikt.
- Testvideo's staan in `backend/tests/fixtures/videos/`. Fout zijn `corrupt.mp4`, `h265-512x256.mp4` en `too-large-6144x3072.mp4`;
  `clip.mov` wordt al geweigerd vóór het venster.

## Stap 1: tests per onderdeel, tijdens het bouwen

Alleen het onderdeel waaraan gewerkt wordt. De backendtests hebben de testdatabase uit `README.md` nodig. Bijvoorbeeld:

```powershell
npm --prefix frontend test -- inline-text-field video-card course-card
```

```powershell
npm --prefix backend test -- videoInUseWarning adminVideosUpdate videoEdit
```

```powershell
npm --prefix e2e run test:local -- tests/026-manual-check-improvements
```

## Stap 2: laten zien

De tabel hieronder om het zelf te bekijken op https://localhost (zonder schermafbeeldingen, op verzoek van de gebruiker), en de melding dat de hele testsuite nog niet gedraaid is.
Verwerk de feedback en laat het opnieuw zien tot er geen feedback meer is.

| # | Doe dit | Verwacht | Controle |
|---|---|---|---|
| 1 | Zet de ongebruikte video van Publiek op Selectief met B, en daarna op Privé | Beide keren meteen bewaard, geen vraag | 4.15, 4.16 |
| 2 | Zet de video die B gebruikt op Privé | "1 organisatie gebruikt deze video in een cursus …"; "Annuleren" verandert niets | 4.16 |
| 3 | Zet dezelfde video op Selectief, met alleen C en daarna met B | Met alleen C de vraag, met B niet | 4.15 |
| 4 | Doe 1 en 2 als beheerder | Dezelfde regel | — |
| 5 | Wijzig een titel zodat de kaart verplaatst, druk op Enter en beweeg de muis niet | Geen titel gemarkeerd; Tab gaat verder op dezelfde kaart | 4.10 |
| 6 | Maak een titel leeg, op een video- en een cursuskaart | De oude titel, zonder melding | 4.11 |
| 7 | Zet het netwerk uit en wijzig een beschrijving; zet het weer aan | "… geen internetverbinding …"; daarna werkt "Opnieuw proberen" | 4.13 |
| 8 | Wijs teksten aan op beide soorten kaarten | Een licht vlak, geen potlood | — |
| 9 | Kies een goed, een fout en weer een goed bestand; "Uploaden", prullenbak, "Uploaden" | Alleen het foute wordt overgeslagen | 4.8 |
| 10 | Kies drie goede bestanden; "Uploaden", dan het kruisje | Het venster sluit; de eerste upload loopt door | 4.8 |
| 11 | Wacht tot het uploadvenster sluit en klik op de knop | De gelukte uploads staan er nog; het venster blijft open | — |
| 12 | Log uit en log in hetzelfde tabblad in als B | De geschiedenis is leeg; geen melding op het inlogscherm | — |
| 13 | Wissel tussen de inlogschermen en typ een verkeerd wachtwoord | Niets verspringt; geen lege ruimte in het blok; de melding staat eronder | — |
| 14 | Wijzig kleuren en logo en zet ze terug | Niets verspringt; elke knop herstelt alleen zijn eigen onderdeel | — |
| 15 | Wijzig als beheerder een naam, beschrijving en beschikbaarheid op de kaart; bekijk ook het venster en het logboek | Werkt precies zoals in de videobibliotheek; overal dezelfde iconen en kleuren | 6.18 |
| 16 | Open een bestaande en een nieuwe organisatie | De waarschuwing staat één keer | 2.5 |
| 17 | Zet een Publieke cursus die niemand heeft overgenomen op Privé; daarna een die B heeft overgenomen | Eerst geen vraag; daarna "1 organisatie heeft deze cursus overgenomen. …" | 6.15 |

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

Vink daarna 4.8, 4.10, 4.11, 4.13, 4.15, 4.16 en 6.18 af in `docs/handmatige-controle-ui-specs.md` en werk T044 (spec 023) en
`docs/backlog.md` bij. Bevestig ook de gewijzigde teksten van 2.5, 4.17 en 6.15. Tel na: 83 afgevinkt (met de vier van spec 027), 1 vervallen, 1 niet van toepassing (SC-010).
