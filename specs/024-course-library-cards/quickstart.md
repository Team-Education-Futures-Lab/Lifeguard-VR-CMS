# Quickstart: Cursusbibliotheek: duidelijk overnemen en beschikbaarheid op de card

**Contract**: [contracts/ui.md](contracts/ui.md) | **Data**: [data-model.md](data-model.md)

## Voorbereiding

- De omgeving draait zoals in `README.md`, met drie organisaties: A (jij), B en C.
- A heeft een gepubliceerde cursus, een concept, een cursus met wijzigingen die nog niet gepubliceerd zijn en een eigen kopie.
- B deelt minstens drie cursussen die A nog niet heeft.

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

Verwacht: alles slaagt. De nieuwe e2e-tests komen in `e2e/tests/024-course-library-cards/`.

Controle op oude teksten (SC-007). Verwacht: geen schermteksten:

```powershell
git grep -n -E "Op de Quest: versie|beschikbaar \(versie|Cursus toevoegen aan jouw|Deze cursus zelf aanpassen" -- frontend/src
```

## Handmatige controle

| # | Doe dit | Verwacht |
|---|---------|----------|
| 1 | Open een cursus van B en klik op "Toevoegen aan mijn organisatie" | Geen vraag; korte animatie; knop groen met "Overgenomen", op dezelfde plek |
| 2 | Sluit het venster | Label "Al overgenomen" op de card; aantal bij de overgenomen cursussen één hoger |
| 3 | Open dezelfde cursus opnieuw | Meteen groen, geen animatie |
| 4 | Zet "minder beweging" aan en neem een tweede cursus over | Geen animatie, wel meteen groen |
| 5 | Zet het netwerk uit en neem een derde cursus over | Uitleg boven de knop, niet groen; na herstel lukt het alsnog |
| 6 | Vertraag het netwerk en dubbelklik op de knop | "Bezig met toevoegen…"; één keer overgenomen |
| 7 | Laat het overnemen mislukken terwijl je het venster sluit | Korte melding met de naam van de cursus |
| 8 | Kies bij een overgenomen cursus "Aanpassen" en dan "Annuleren" | De tekst met de naam van B; daarna is er niets veranderd |
| 9 | Doe het opnieuw en kies "Kopie maken" | De editor opent met de kopie |
| 10 | Bekijk de cards in alle tabbladen | Geen versienummer, datum of "bewerkt", ook niet in een melding; labels zijn er nog; cards even hoog |
| 11 | Zet de gepubliceerde cursus van Privé op Publiek | Meteen bewaard; je blijft in de bibliotheek; B ziet de cursus |
| 12 | Zet hem op Selectief met B | Lijst met organisaties en uitleg over de eigen organisatie; C ziet de cursus niet |
| 13 | Zet hem op Privé | Bevestiging; "Annuleren" verandert niets |
| 14 | Zet het concept op Publiek | Bewaard; andere organisaties zien het nog niet |
| 15 | Klik op de beschikbaarheid van de eigen kopie | Geen menu; de tooltip legt uit waarom |
| 16 | Klik naast de knoppen op een card | Eigen cursus: de editor. Andere cursus: het venster met versie en datum |
| 17 | Doe 1, 8, 11 en 12 met alleen het toetsenbord | Alles lukt, met zichtbare focus |
| 18 | Doe 1, 5 en 11 met een schermlezer | Gelukt, mislukt en opgeslagen worden genoemd |
| 19 | Bekijk alles op 1280, 901 en 375 px breed | Menu en teksten vallen niet buiten beeld |

SC-001 en SC-002 vragen een usabilitytest met minstens 5 docenten; die valt buiten deze controle.
