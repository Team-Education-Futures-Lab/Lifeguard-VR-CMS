# UI-contract: Publiceerknop, titelmenu en terugknop

**Feature**: [spec.md](../spec.md) | **Research**: [research.md](../research.md) | **Data**: [data-model.md](../data-model.md)

Vervangt in `specs/020-editor-topbar/contracts/ui.md` §1 de onderdelen 1–4 en 6, en in §3 het menu van de publiceerknop
en de keuze in het publiceervenster. De rest van dat contract blijft gelden.

## 1. Topbar, van links naar rechts

| # | Onderdeel | Zie | `data-test` |
|---|-----------|-----|-------------|
| 1 | Terugknop | §5 | `back` |
| 2 | Titelvak: titelknop en label 360°/Plat | §3 | `course-menu`, `editor-video-mode` |
| 3 | Publiceerknop | §2 | `publish-control` |
| 4 | Beschikbaarheidsknop | deel 1 | `availability-button` |
| – | vrije ruimte | | |
| 5 | Ongedaan maken, Opnieuw, "nog te doen", Opslaan | deel 1 | bestaande namen |

- Altijd één regel, 57 px hoog, vanaf 1024 px breed.
- Een andere publicatietoestand of "Bezig…" verschuift niets meer dan 1 px. De knoppen links staan direct na de titel
  en schuiven alleen mee als de titel, of het label 360°/Plat, verandert. De knoppen rechts staan altijd vast.
- Publiceerknop, beschikbaarheidsknop en "Opslaan" zijn precies even groot: 160 × 40 px, en
  tot 1100 px schermbreedte 150 × 40 px.
- Weg uit de topbar: publicatiestatus met versie en datum, herkomsticoon en prullenbak.

## 2. Publiceerknop

Groep `publish-control` met `data-state` `off`, `outdated` of `current`. Teksten en kleuren: data-model.md.

De knop die publiceert of bijwerkt heet `publish`; de knop die het menu opent heet `publish-menu`.

| Toestand | Hoofdknop | Pijltje |
|---|---|---|
| `off` | `publish`: publiceert | geen; de ruimte blijft leeg |
| `outdated` | `publish`: werkt bij | `publish-menu`: eigen knop, naam "Meer opties voor publiceren", na een verticale lijn |
| `current` | `publish-menu`: opent het menu | onderdeel van de hoofdknop, na een verticale lijn |

- Icoon `headset` links, decoratief. Geen lijn tussen icoon en tekst.
- Toegankelijke naam: status en actie samen, bijvoorbeeld "Niet bijgewerkt: Bijwerken op de VR-brillen".
- De knop die het menu opent, heeft `aria-haspopup="menu"` en `aria-expanded`.
- **Menu** (`publish-menu-list`, `role="menu"`): alleen "Van bril halen" (`unpublish`). Pijl omlaag opent, Escape sluit en
  zet de focus terug.
- **Uitgeschakeld** tijdens opslaan en publiceren, met "Bezig…" alleen bij publiceren en van de bril halen.
- De focusrand is buiten de knop zichtbaar in alle drie de kleuren.

**Bevestiging bij Publiceren** (`publish-dialog`, alleen `off`): titel "Cursus publiceren?", tekst "De cursus komt op de
VR-brillen van jullie organisatie.", knoppen "Annuleren" en "Publiceren". Daaronder één regel (`library-note`):

| Beschikbaarheid | Regel |
|---|---|
| Privé | Andere organisaties zien deze cursus niet. |
| Selectief | De gekozen organisaties zien hem ook in de cursusbibliotheek. |
| Publiek | Alle organisaties zien hem ook in de cursusbibliotheek. |
| Eigen kopie | de bestaande uitleg (`copy-not-shared`) |

**Bevestiging bij Van bril halen** (`unpublish-dialog`): titel "Cursus van de bril halen?", knop "Van bril halen". De
bestaande tekst en waarschuwingen blijven.

**Meldingen**: "Gepubliceerd als versie N" en "Versie N staat weer op de VR-brillen" blijven. Nieuw: "Bijgewerkt naar
versie N", "Alles is al bijgewerkt", "Cursus is van de bril gehaald", "Bijwerken is niet gelukt. Probeer het opnieuw." en
"Van de bril halen is niet gelukt. Probeer het opnieuw."

## 3. Titelknop

- Van links naar rechts: titel met "…", potlood, pijltje. Het beschikbaarheidsicoon is weg (besluit 2026-12-23): de
  beschikbaarheidsknop ernaast toont het al. Tooltip en toegankelijke naam noemen de beschikbaarheid nog.
- De knop is zo breed als de titel, met een maximum. Het label 360°/Plat en de knoppen staan er direct achter.
- Het potlood is zichtbaar bij aanwijzen en toetsenbordfocus; de ruimte is er altijd.
- Tooltip: de volledige titel en op een tweede regel "Beschikbaarheid: Privé" (of Selectief, Publiek).
- Toegankelijke naam: "[titel], titel en beschrijving aanpassen. Beschikbaarheid: Privé". `aria-haspopup="dialog"`.
- De titelknop toont de tekst uit het veld, of de laatst opgeslagen titel als het veld leeg is.

## 4. Titelmenu (`course-menu-panel`)

Niet-modaal `role="dialog"`, naam "Cursusgegevens", 400 px breed, onder de titelknop. De focus gaat naar "Titel".

| # | Onderdeel | `data-test` |
|---|-----------|-------------|
| 1 | Veld "Titel", één regel, teller tot 255 | `settings-name` |
| 2 | Veld "Beschrijving", 6 regels, teller tot 1000, met de voorbeeldtekst uit FR-016 | `settings-description` |
| 3 | Opslagmelding, vaste regel, `role="status"` | `details-state` |
| 4 | Beschikbaarheid: dezelfde `AvailabilityButton` | `availability-button` |
| 5 | Versieregel | `course-version` |
| 6 | "Gebaseerd op … van …", alleen bij een eigen kopie | `course-menu-origin` |
| 7 | Rode knop met prullenbak, "Cursus verwijderen" (`btn-danger-solid`) | `delete-course` |

- **Onderaan**: "Cursus verwijderen" staat onder de beschikbaarheidsknop en is precies even groot. De versie en de herkomst
  staan rechts, met 32 px ertussen.
- **Leeg veld**: "Vul een titel in." of "Vul een beschrijving in." (`settings-error`), gekoppeld aan het veld. Bij sluiten komt
  de laatst opgeslagen waarde terug.
- **Sluiten**: Escape (focus terug op de titelknop), klik erbuiten, nog een klik op de titelknop of Tab voorbij het einde.
  Sluiten slaat eerst op. Escape sluit eerst open beschikbaarheidsopties.
- **Vensters vanuit het menu**: opent een keuze een venster (organisaties kiezen, een vraag of een waarschuwing), dan sluit het titelmenu.
  Na het venster staat de focus op de titelknop.
- **Verwijderen**: de bestaande bevestiging uit deel 1.
- Op het scherm heet het voortaan "titel"; meldingen van de server met "naam" komen niet in dit menu voor, omdat de editor
  dezelfde grenzen vooraf bewaakt.

## 5. Terugknop en verlaten

- **Terugknop**: een link met rand, pijl naar links en de tekst "Cursusbibliotheek"; gaat naar `/course-library`.
- **Vraag bij niet-opgeslagen wijzigingen**, ook via het hoofdmenu of de terugknop van de browser:

  | Deel | Tekst |
  |---|---|
  | Titel | Wijzigingen niet opgeslagen |
  | Tekst | Wil je je wijzigingen opslaan voordat je deze pagina verlaat? |
  | Knop 1 (primair) | Opslaan en terug; bij een ander doel dan de cursusbibliotheek "Opslaan en verlaten" |
  | Knop 2 | Niet opslaan |
  | Knop 3 | Annuleren (ook Escape en klikken naast het venster) |

- Naar een inlogpagina of bij een verwijderde cursus komt er geen vraag, zoals nu.

## 6. Gedeeld bevestigingsvenster (`confirmDialog`)

Nieuwe optie `extraLabel`; die keuze geeft `'extra'` terug. Elk bevestigingsvenster krijgt een toegankelijke naam, Escape als
annuleren, focus op "Annuleren" bij openen en de focus terug bij sluiten. `data-test`: `confirm-cancel`, `confirm-extra` en
`confirm-ok`.
