# Quickstart: Cursusoverzicht – elke cursus als dezelfde kaart

**Feature**: [spec.md](spec.md) | **Plan**: [plan.md](plan.md)

Hoe je controleert dat de feature werkt. Details van velden en opmaak staan in
[contracts/api.md](contracts/api.md) en [contracts/ui.md](contracts/ui.md).

## Voorbereiding

- De ontwikkelomgeving draait (Docker Compose, zoals in de README), met de testgegevens van de seed.
- Drie organisaties:
  - **A** met een eigen logo; deelt cursus "Stroming" algemeen (gepubliceerd, met een video op de route).
  - **B** zonder eigen logo en zonder eigen kleuren; neemt "Stroming" over en maakt er ook een eigen
    kopie van (spec 011), plus een eigen cursus "Alleen vragen" zonder video's (nooit gepubliceerd).
  - **C** met eigen kleuren.

## Automatische tests

```powershell
cd backend; npm test
```

```powershell
cd frontend; npm test
```

```powershell
cd e2e; npm run test:local
```

`test:local` start een eigen testomgeving met een lege database (Compose-project `e2e`) en ruimt die
daarna op; alleen bepaalde mappen draaien kan met `npm run test:local -- tests/015-course-overview-cards`.

Verwacht: alles groen, ook de ongewijzigde e2e-tests van 004, 006, 009, 010, 011 en 012 (SC-006).

## Handmatige scenario's

| # | Stap | Verwacht |
| --- | --- | --- |
| 1 | Log in als B, open "Cursussen" op 1280 px breed | Drie kaarten (eigen cursus, eigen kopie, overgenomen) met dezelfde vier onderdelen naast elkaar en precies dezelfde hoogte (SC-001, SC-002) |
| 2 | Bekijk de herkomst | "Eigen" (icoon gebouw), "Gebaseerd op Stroming van A" (icoon kopie), "Overgenomen van A" (icoon link) |
| 3 | Bekijk de logo's | Eigen cursus en kopie: NRZ-schild (B heeft geen eigen logo); overgenomen: logo van A |
| 4 | Bekijk de thumbnails | Kopie en overgenomen cursus: afbeelding van de eerste video op de route; "Alleen vragen": vervangende afbeelding, kaart even hoog |
| 5 | Publiceer de kopie, wijzig daarna in het concept de eerste video | De kaart houdt de afbeelding van de versie op de Quest; de status meldt wijzigingen (Clarifications) |
| 6 | Klik op de kaart van de eigen cursus, ga terug, klik op de kaart van de overgenomen cursus | Editor opent; daarna het venster van de overgenomen cursus |
| 7 | Tab door de pagina en druk Enter op een kaart | Eén tabstop per kaart (plus de verwijderknop), focusring zichtbaar, volledige beschrijving als tooltip; Enter opent |
| 8 | Klik op de prullenbak bij de eigen cursus | Bevestiging "Cursus verwijderen?" zoals nu; de editor opent niet |
| 9 | Als A: verwijder het eigen logo. Als B: herlaad "Cursussen" | Bij de overgenomen cursus staat het NRZ-schild |
| 10 | Als beheerder: verwijder organisatie A. Als B: herlaad | NRZ-schild en de melding dat de eigenaar niet meer bestaat (spec 010) |
| 11 | Maak het venster 375 px en 768 px breed | Onderdelen onder elkaar, niets buiten de kaart, verwijderknop zichtbaar (SC-002) |
| 12 | Open de inlogpagina's (organisatie en beheerder) | Volledig NRZ-logo met tekst |
| 13 | Log in als B, kijk naar navigatie en huisstijlinstellingen | NRZ-schild, kleuren donkerblauw en lichtblauw; tekst op lichtblauw is donker (leesbaar) |
| 14 | Log in als C | Eigen kleuren van C ongewijzigd (FR-020) |
| 15 | Laat een Quest van B synchroniseren | Niets veranderd aan de Quest (FR-022) |
| 16 | Maak 50 cursussen (seed of script) en open "Cursussen" | De pagina is even vlot als voorheen (SC-007); afbeeldingen laden bij scrollen |
| 17 | Zoek in de app naar het Yonder-logo of de oude kleuren | Nergens meer als standaard (SC-005) |
| 18 | Laat een docent die de pagina niet kent per kaart hardop zeggen van wie de cursus is, wat er op de Quest staat en waar hij over gaat (stopwatch) | Binnen 5 seconden per kaart, voor alle drie de soorten (SC-003) |
| 19 | Controleer met een contrastmeter (browser-devtools of WebAIM) in de NRZ-kleuren: knoppen, meldingen, navigatiebalk, de pagina "Cursussen" en de editor (vraagknooppunten, route-overzicht) | Elke tekst minstens 4,5 : 1, grote tekst en iconen minstens 3 : 1 (FR-021) |

## Open punt buiten de code

- De NRZ bevestigt dat het schild los gebruikt mag worden. Zo niet: vervang
  `frontend/public/default-logo.png` door het volledige logo (research R10).
