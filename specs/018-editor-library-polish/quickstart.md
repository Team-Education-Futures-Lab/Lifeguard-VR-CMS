# Quickstart: Kleine verbeteringen in de cursus-editor en de bibliotheken

**Feature**: [spec.md](spec.md) | **Plan**: [plan.md](plan.md) | Contract: [ui](contracts/ui.md) | Data: [data-model](data-model.md)

## Voorbereiding

1. Start de ontwikkelomgeving zoals gewoonlijk (Docker Compose) of de e2e-omgeving met
   `cd e2e; npm run test:local -- --keep` (https://localhost:9443).
2. Maak twee organisaties: **A** en **B**.
3. A uploadt:
   - een 360°-video "Strand overzicht" en een platte video "Redding bij de pier";
   - een 360°-video "Plattegrond zwembad" en een platte video "Duik 360";
   - een video met een naam van 200 tekens zonder spaties en een met 200 tekens met spaties.
   A zet "Strand overzicht" op "Algemeen beschikbaar".
4. A maakt:
   - cursus **K1** (concept, met de twee lange namen);
   - cursus **K2**, gepubliceerd "Algemeen beschikbaar", met "Redding bij de pier" (plat);
   - cursus **K3**, gepubliceerd "Algemeen beschikbaar", met "Strand overzicht" (360°).
5. B neemt K3 over en maakt van K2 een eigen kopie ("Aanpassen"), zodat K3 één ontvanger heeft.

## Automatische tests

```powershell
cd frontend; npm test
```

```powershell
cd backend; npm test
```

```powershell
cd e2e; npm run test:local
```

De layout-controles (SC-001, SC-002) staan alleen in de e2e-tests van
`e2e/tests/018-editor-library-polish/` (research R7).

## Scenario's (handmatig)

| # | Stappen | Verwacht |
| --- | --- | --- |
| 1 | A opent K1 in "Canvas + paneel", selecteert het blok met de lange naam zonder spaties | Paneel blijft even breed; naam afgekapt met "…"; knop Sluiten en "Wijzig" in beeld; geen horizontale schuifbalk; muis op de naam toont de volledige naam |
| 2 | Zelfde in "Canvas" (venster) en "Lijst" | Blok op het canvas en venster blijven binnen hun breedte; lijst zonder horizontale schuifbalk |
| 3 | Open de videokeuze in K1 | Elke video in zijn vak, naam max. 2 regels met "…"; label 360°/Plat en eigenaar zichtbaar |
| 4 | Herhaal 1–3 met het venster op 1024, 1280, 1440 en 1920 px breed | Overal hetzelfde |
| 5 | Wijzig iets in K1 en klik "Opslaan als concept"; let op de kop | Niets verschuift; de melding "Opgeslagen, nog N punten open" verschijnt onder de knop Opslaan en verdwijnt na 2,5 s; de kop blijft even hoog |
| 6 | Los het laatste open punt op | "Cursus is compleet" verschijnt; niets anders verschuift |
| 7 | Publiceer K1 | Het publicatiemenu toont "Bezig…" en de melding "Gepubliceerd als versie 1"; niets verschuift |
| 8 | Videobibliotheek: zoek "plat", "platte", "360", "360°", "360 graden" | "plat": "Redding bij de pier" en "Duik 360" (soort) en "Plattegrond zwembad" (naam); "platte": hetzelfde ("Plattegrond" bevat "platte"); "360": "Strand overzicht" en "Plattegrond zwembad" (soort) en "Duik 360" (naam); "360°" en "360 graden": alleen de 360°-video's |
| 9 | Filter "Soort video" op "Plat" en zoek "360" | Alleen "Duik 360" |
| 10 | Herhaal 8 in "Mijn cursussen", "Overgenomen", "Ontdekken" (als B) en in de videokeuze | Zelfde regel voor cursussen en video's |
| 11 | A opent K3 in de editor en klikt op de naam | Menu met bovenaan het gebouw en "Eigen", dan "Naam en beschrijving…"; in de kop staat tussen opnieuw en de controlestatus een rode prullenbak |
| 12 | Kies "Naam en beschrijving…" | Het bekende venster opent |
| 13 | Klik op de rode prullenbak in de kop | Bevestiging met de zinnen over de VR-brillen, de cursusbibliotheek en "1 organisatie heeft deze cursus overgenomen en houdt haar huidige versie." |
| 14 | Vergelijk met het prullenbakje bij K3 in "Mijn cursussen" | Woord voor woord dezelfde tekst |
| 15 | In de editor: "Annuleren" | Je blijft in de editor, niets veranderd |
| 16 | Wijzig iets (niet opslaan), verwijder K3 via het menu | Geen vraag over niet-opgeslagen wijzigingen; je staat op "Mijn cursussen", K3 is weg, aantal −1, melding "Cursus verwijderd" |
| 17 | B: open het overgenomen K3 in "Overgenomen" | B houdt K3 (link-icoon, "Overgenomen van A"); het venster toont bovenaan het link-icoon |
| 18 | B opent de eigen kopie van K2 in de editor | Kopie-icoon voor de naam; tooltip "Gebaseerd op K2 van A"; geen losse tekst in de kop; bovenaan het menu staat "Gebaseerd op K2 van A" |
| 19 | B opent in "Ontdekken" een cursus van A | Bovenaan het venster: wereldbol + "Gedeeld door A"; klik op "A" filtert op A |
| 20 | Bekijk de kaarten in de drie tabbladen | Iconen duidelijk groter dan voorheen (18 px) |
| 21 | B: videobibliotheek, venster van een video, videokeuze | Eigen video: gebouw + "Eigen"; video van A: wereldbol + "A"; overal hetzelfde icoon |
| 22 | Druk in het menu bij de naam op pijl omlaag, Escape | Focus gaat naar het volgende item; Escape sluit en zet de focus op de naam |

## Afronden

- `docs/backlog.md`: de vijf items gemarkeerd als gebouwd (spec 018), "Vraag als eindpunt" weg, de
  verwijzingen in "UI-refactor van de cursus-editor" bijgewerkt (FR-027).
- Resultaten van de handmatige scenario's hier noteren.
