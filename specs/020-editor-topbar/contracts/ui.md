# UI-contract: Duidelijke topbar in de cursuseditor

**Feature**: [spec.md](../spec.md) | **Research**: [research.md](../research.md) | **Data**: [data-model.md](../data-model.md)

Vervangt in §1 van `specs/018-editor-library-polish/contracts/ui.md` alles rechts van het publicatiemenu. De
publiceerknop en alles links daarvan houden dat contract.

> [specs/021 ui.md](../../021-publish-title-menu/contracts/ui.md) vervangt in §1 de onderdelen 1–4 en 6, in §3 het menu van de publiceerknop, de keuze in het
> publiceervenster en het venster met drie keuzes, en in §4 de knop. De topbar is sindsdien altijd één regel en ook de
> onderdelen links staan vast. De bevestiging bij verwijderen blijft.

## 1. Topbar, van links naar rechts

| # | Onderdeel | Gedrag | `data-test` |
|---|-----------|--------|-------------|
| 1–4 | Terug, titel met menu, 360°/Plat, publicatiestatus en publiceerknop met menu | **ongewijzigd** (buiten scope) | bestaande namen |
| 5 | Beschikbaarheidsknop | zie §3 | `availability-button` |
| 6 | Hele cursus verwijderen | zie §4 | `delete-course` |
| – | vrije ruimte | | |
| 7 | Ongedaan maken, Opnieuw | ongewijzigd, ook de sneltoetsen; krijgen een `aria-label` | – |
| 8 | Nog te doen | zie §5 | `complete` / `todo` |
| 9 | Opslaan | zie §2 | `save` |
| – | Melding na opslaan | ongewijzigde plek onder de knop | `saved-flash` |

- Vanaf 1024 px niet hoger dan nu bij dezelfde cursus; smaller wordt niet ondersteund.
- Onderdelen 7–9 staan tegen de rechterkant. Onderdelen 5 en 6 mogen meeschuiven met de titel en de
  publicatiestatus.
- Opslaan, een andere "nog te doen"-stand en een andere beschikbaarheid verschuiven niets meer dan 1 px.
- Weg uit de topbar: de weergaveknoppen en "Canvas ordenen".

## 2. Opslaan

- **Knop**: "Opslaan" (iets op te slaan), "Opslaan…" (bezig) of "Opgeslagen" (niets op te slaan,
  uitgeschakeld). In elke toestand groen (`--ok`), nooit de huisstijlkleur.
- **Melding**: "Opgeslagen", of "Opgeslagen, nog N punten open".

## 3. Beschikbaarheid

> Sinds [specs/021 ui.md](../../021-publish-title-menu/contracts/ui.md) staat dezelfde knop ook in het titelmenu, en vervallen het item "Beschikbaarheid wijzigen" en de keuze in
> het publiceervenster.

- **Knop**: een echte `<button>` met icoon, tekst en pijltje, wit op de statuskleur. Toegankelijke naam:
  "Beschikbaarheid: Privé" (of Selectief, Publiek). Altijd zo breed als "Selectief".
- **Dropdown** (`availability-menu`, `role="menu"`): Privé, Selectief en Publiek (`pick-private`,
  `pick-selective`, `pick-public`; `role="menuitemradio"`), elk precies zoals de knop
  eruitziet: wit icoon en naam op de statuskleur, zonder uitleg. De huidige status heeft een vinkje.
  Pijltjestoetsen en Escape werken.
  - Privé en Publiek worden meteen opgeslagen. Alleen de vraag over organisaties die toegang verliezen en de
    waarschuwing over beperkte video's kunnen nog verschijnen; annuleren verandert dan niets.
  - Selectief opent het venster "Organisaties kiezen", ook als Selectief al de status is.
- **Eigen kopie**: zelfde uiterlijk zonder pijltje, `aria-disabled="true"` maar wel te focussen, met de
  bestaande uitleg dat een aangepaste kopie niet gedeeld kan worden als tooltip en beschrijving.
- **Venster** "Beschikbaarheid wijzigen" (`availability-dialog`, vanuit het menu van de publiceerknop), keuzes:

  | Keuze | Uitleg |
  |-------|--------|
  | Publiek | Alle organisaties zien deze cursus in de cursusbibliotheek. |
  | Selectief | Jouw eigen organisatie en de organisaties die je kiest. Jouw organisatie houdt altijd toegang. |
  | Privé | Alleen jouw organisatie ziet deze cursus. |

- **Niet gepubliceerd**: in het venster staat "Andere organisaties zien deze cursus pas nadat je hem
  publiceert." (`availability-not-live`). De vraag over organisaties die toegang verliezen komt dan niet.
- **Menu van de publiceerknop**: "Beschikbaarheid wijzigen" (`change-availability`) blijft, alleen bij een
  gepubliceerde cursus, en opent het venster met de drie keuzes.
- **Publiceervenster**: dezelfde keuzes met dezelfde namen, vooraf ingevuld met de opgeslagen
  beschikbaarheid. Verder ongewijzigd.
- **`AvailabilityBadge`**: props `visibility` en `iconOnly`. Met `iconOnly` is de statusnaam de tooltip en de
  toegankelijke naam.

## 4. Cursus verwijderen

> Sinds [specs/021 ui.md](../../021-publish-title-menu/contracts/ui.md) staat de knop als "Cursus verwijderen" in het titelmenu, niet meer in de topbar.

- **Knop**: alleen een prullenbak, rood op een lichtrode achtergrond (`--err` op `--err-soft`); `title` en
  `aria-label` "Hele cursus verwijderen".
- **Bevestiging**, ook in "Mijn cursussen": titel "Hele cursus verwijderen?", tekst "De hele cursus “<naam>”
  wordt verwijderd, met alle blokken.", knop "Cursus verwijderen". De zinnen over VR-brillen en ontvangers
  blijven. De zin over de cursusbibliotheek komt alleen bij een gepubliceerde, gedeelde cursus.

## 5. Nog te doen

- Compleet: alleen een vinkje (`role="img"`), met tooltip en naam "Cursus is compleet".
- Open punten: een knop met een rode cirkel en wit aantal; naam volgens data-model.md, `aria-expanded`.
- De lijst (`todo-list`) blijft gelijk, zonder de kopregel. Escape sluit hem en zet de focus terug.
- Beide toestanden zijn even breed.

## 6. Canvas

- Rechtsonder, in de groep van de zoomknoppen: "Canvas ordenen" (`tidy`), alleen een icoon.
- Alle vier de knoppen in die groep hebben een `title` en een `aria-label`.
- De editor toont altijd het canvas, met het paneel zodra een blok geselecteerd is.
