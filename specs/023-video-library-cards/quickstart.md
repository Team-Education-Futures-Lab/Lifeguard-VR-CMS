# Quickstart: Videobibliotheek: slepen, uploaden en aanpassen op de card

**Contract**: [contracts/ui.md](contracts/ui.md) | **Data**: [data-model.md](data-model.md)

## Voorbereiding

- De omgeving draait zoals in `README.md`, met minstens drie organisaties: A (jij), B en C.
- A heeft minstens vier eigen video's: één met een titel van 255 tekens en een lange beschrijving, één zonder beschrijving.
- B deelt een publieke video met een lange beschrijving.
- Testvideo's staan in `backend/tests/fixtures/videos/`. Geldig: `valid-512x256.mp4`, `valid-silent-1024x512.mp4` en
  `square-1024x1024.mp4`. Ongeldig: `clip.mov`, `corrupt.mp4`, `h265-512x256.mp4` en `too-large-6144x3072.mp4`.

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

```powershell
npm --prefix e2e run test:local
```

Verwacht: alles slaagt. De nieuwe e2e-tests komen in `e2e/tests/023-video-library-cards/`.

Controle op oude namen (SC-010). Verwacht: geen schermteksten, hooguit commentaar:

```powershell
git grep -n -i -E "algemeen beschikbaar|selectief beschikbaar|alleen eigen organisatie" -- frontend/src backend/src
```

Daarna op de losse oude labels, zoals in de oude card en het logboek. Verwacht: geen labels van een keuze:

```powershell
git grep -n -E "'(A|a)lgemeen'|'selectief'|'(A|a)lleen eigen" -- frontend/src backend/src
```

## Handmatige controle

| # | Doe dit | Verwacht |
|---|---------|----------|
| 1 | Open de videobibliotheek | Sleepvlak rechts, cards even hoog, gesorteerd op Naam (A–Z), geen datum |
| 2 | Sleep een bestand boven de pagina | Het sleepvlak valt op; erboven staat "Laat los om toe te voegen" |
| 3 | Laat het naast het vlak los | Er gebeurt niets; je blijft op de pagina |
| 4 | Laat drie geldige video's en `clip.mov` los op het vlak | Venster met "1 van 3" en de uitleg over `clip.mov` |
| 5 | Klik op "Uploaden" | Meteen "2 van 3"; het voortgangsvenster is open |
| 6 | Dubbelklik op "Uploaden" | Er start maar één video |
| 7 | Haal de laatste weg met de prullenbak | Het venster sluit, de uploads gaan door |
| 8 | Wacht tot alles klaar is en tel | Het voortgangsvenster sluit na 5 seconden |
| 9 | Laat de server een upload weigeren | Het venster blijft open, met reden; geen losse melding |
| 10 | Sluit de voortgang tijdens een upload die gaat mislukken | De voortgang opent weer met de reden |
| 11 | Pas een titel aan en klik ernaast | "Opgeslagen"; na verversen klopt de titel |
| 12 | Maak een titel leeg en klik ernaast | De oude titel komt terug, met uitleg |
| 13 | Zet het netwerk uit en pas een beschrijving aan | Fout op de card, je tekst blijft; "Opnieuw proberen" werkt na herstel |
| 14 | Open de titel van 255 tekens | De hele tekst is te zien; andere cards verschuiven niet |
| 15 | Zet een video van Privé op Publiek | Meteen een groene wereldbol, zonder vraag |
| 16 | Zet hem op Selectief met B | Organisatielijst met uitleg; daarna een blauw gebouw |
| 17 | Zet hem op Privé | Korte waarschuwing "1 organisatie kan…"; "Annuleren" verandert niets |
| 18 | Bekijk de video van B | Geen potlood, icoon of "Verwijderen"; de hele beschrijving is te openen |
| 19 | Verwijder een eigen video | Eerst een bevestiging met de naam; daarna focus op een card ernaast |
| 20 | Wijzig een cursus en upload dan uit een videoblok | Hetzelfde venster; voortgang naast de sidebar en in de lijst; de wijziging is er nog |
| 21 | Bied de vier ongeldige bestanden aan in bibliotheek en editor | Overal dezelfde meldingen |
| 22 | Bekijk "Mijn cursussen", beheer en logboek | Overal Privé, Selectief en Publiek |
| 23 | Doe 1, 4, 5, 7, 11, 12 en 15 tot en met 20 met alleen het toetsenbord | Alles lukt met zichtbare focus; bij 4 met "Bestanden kiezen" |
| 24 | Doe 5, 9 en 11 met een schermlezer | Stap, fout en "Opgeslagen" worden genoemd; geen procenten |
| 25 | Bekijk alles op 1024 px en 800 px breed | Niets valt buiten beeld; op 800 px staat het sleepvlak boven de cards |

Bij stap 9 en 10 vangt het venster bekende slechte bestanden al af; de e2e-test bootst daarom het antwoord van de server na.

SC-001 tot en met SC-003 vragen een usabilitytest met minstens 5 docenten; die valt buiten deze controle.
