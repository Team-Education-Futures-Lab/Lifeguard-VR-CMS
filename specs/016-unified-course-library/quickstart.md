# Quickstart: Eén cursusbibliotheek

**Feature**: [spec.md](spec.md) | **Plan**: [plan.md](plan.md) | Contracten: [api](contracts/api.md), [ui](contracts/ui.md)

## Voorbereiding

1. Start de ontwikkelomgeving zoals gewoonlijk (Docker Compose) of de e2e-omgeving met
   `cd e2e; npm run test:local -- --keep` (https://localhost:9443).
2. Maak twee organisaties: **A** (met eigen logo) en **B** (zonder eigen huisstijl).
3. A maakt drie cursussen en publiceert ze "Algemeen beschikbaar": één met video's (360°), één plat, één
   met alleen vragen.
4. B maakt twee eigen cursussen (één concept, één gepubliceerd en daarna gewijzigd), neemt één cursus van
   A over en maakt van een tweede overgenomen cursus van A een eigen kopie ("Aanpassen").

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

## Scenario's (handmatig)

| # | Stappen | Verwacht |
| --- | --- | --- |
| 1 | Log in als B | Je komt in de Cursusbibliotheek op "Mijn cursussen"; het menu toont Cursusbibliotheek · Videobibliotheek · Huisstijl · Quest koppelen |
| 2 | Bekijk de tabbladen | "Mijn cursussen 3", "Overgenomen 1", "Ontdekken 3"; eigen gedeelde cursussen van B staan niet in "Ontdekken" |
| 3 | Klik "Ontdekken", dan de terugknop van de browser | Terug op "Mijn cursussen" |
| 4 | Open `/course-library?tab=taken-over` in een nieuw tabblad | "Overgenomen" staat open |
| 5 | Open `/courses` | "Mijn cursussen" staat open; `/courses/<id>` opent nog de editor |
| 6 | Open een eigen cursus, klik "terug" | Terug in de Cursusbibliotheek, zelfde tabblad |
| 7 | In "Ontdekken": bekijk de overgenomen cursus van A | Kaart zoals de andere, "Gedeeld door A", logo van A, "Al overgenomen" en "Bekijken" |
| 8 | Klik "Bekijken" | "Overgenomen" staat open met het venster van die cursus |
| 9 | Neem in "Ontdekken" de derde cursus van A over | Daarna "Al overgenomen"; "Overgenomen" toont 2, zonder herladen |
| 10 | "Mijn cursussen": filter op "Gepubliceerd met wijzigingen" | Alleen de gewijzigde cursus; boven de lijst "1 van 3 cursussen" |
| 11 | Zoek in "Overgenomen" op de naam van A | Alleen cursussen van A; "Zoekterm en filters wissen" werkt |
| 12 | Zet filters, ga naar de Videobibliotheek en terug | Zelfde tabblad met dezelfde zoekterm en filters |
| 13 | Log uit en weer in | "Mijn cursussen", geen filters |
| 14 | A publiceert een nieuwe versie van de cursus die B overnam | Bij B de teller op "Cursusbibliotheek" en op "Overgenomen" (na herladen); na afhandelen verdwijnen beide |
| 15 | A bekijkt "Mijn cursussen" | Bij de cursus die B overnam: "Overgenomen door 1 organisatie", met de naam van B in de tooltip |
| 16 | Nieuwe organisatie C zonder cursussen | De drie lege tabbladen met hun uitleg en knoppen; "Ontdek cursussen" opent "Ontdekken" |
| 17 | Venster 375 × 812 | Geen horizontale scroll; menuknop opent het menu; Escape sluit het en zet de focus op de knop; tabbladen leesbaar |
| 18 | Venster 1280 × 800 | Menubalk zoals voorheen, geen menuknop; de drie tabbladen en hun aantallen zonder scrollen zichtbaar |
| 19 | Alleen toetsenbord | Tab naar de tabbladen, pijltjes wisselen, Enter op een kaart opent hem; menuknop met Enter/Spatie |
| 20 | Docententest (SC-006) | 4 van 5 docenten vinden zonder uitleg binnen 30 s: een eigen cursus, de overgenomen cursus met een nieuwe versie, een cursus om over te nemen |
