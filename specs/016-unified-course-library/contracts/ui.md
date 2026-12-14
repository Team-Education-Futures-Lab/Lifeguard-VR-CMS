# UI-contract: Eén cursusbibliotheek

**Feature**: [../spec.md](../spec.md) | **Plan**: [../plan.md](../plan.md)

> **Gewijzigd in spec 018** ([../../018-editor-library-polish/contracts/ui.md](../../018-editor-library-polish/contracts/ui.md)):
> de bevestiging bij het prullenbakje in "Mijn cursussen" is dezelfde als bij de prullenbak in de kop van
> de editor (`frontend/src/lib/courseDelete.js`, §3); het venster van een gedeelde cursus toont bovenaan
> de wereldbol met "Gedeeld door <organisatie>" (§4); zoeken vindt ook het soort video (§5).

Teksten Nederlands volgens de spec; code, routes, query-waarden en `data-test`-namen Engels.

## Menubalk (`OrganisationLayout.vue`)

- Items: "Cursusbibliotheek" (`/course-library`), "Videobibliotheek" (`/videos`), "Huisstijl"
  (`/settings/style`), "Quest koppelen" (`/quest`). Daarnaast "Uitloggen".
- "Cursusbibliotheek" is actief (`on`) op `/course-library` en op `/courses/…` (editor).
- De teller van meldingen (`data-test="notice-count"`, tekst van `noticeCountLabel`) staat bij
  "Cursusbibliotheek".

### Tot 900 px breed

```text
┌──────────────────────────────────────────┐
│ [schild] Zwemclub De Dolf…   (2)    [☰]  │
├──────────────────────────────────────────┤   ← paneel, alleen als open
│ Cursusbibliotheek (2)                    │
│ Videobibliotheek                         │
│ Huisstijl                                │
│ Quest koppelen                           │
│ ──────────                               │
│ Uitloggen                                │
└──────────────────────────────────────────┘
```

- Knop: icoon `menu`, `aria-label="Menu"`, `aria-expanded`, `aria-controls` naar het paneel,
  `data-test="menu-button"`. Paneel: `data-test="menu-panel"`, links onder elkaar, het actieve item
  gemarkeerd.
- Sluiten: bij een keuze, met Escape (focus terug naar de knop), opnieuw op de knop of klik buiten het
  paneel.
- De naam van de organisatie kapt af met een beletselteken; de teller blijft in de balk zichtbaar.
- Breder dan 900 px: geen knop, de balk zoals nu.

## Pagina Cursusbibliotheek (`/course-library`, `CourseLibraryView.vue`)

```text
Cursusbibliotheek                                              [+ Nieuwe cursus]
┌─────────────────────┬────────────────┬──────────────────┐
│ Mijn cursussen  3   │ Overgenomen 1 ●│ Ontdekken  24    │
└─────────────────────┴────────────────┴──────────────────┘
[ Zoek op naam of beschrijving        ] [Alle soorten ▾] [Alle statussen ▾]
3 van 12 cursussen                                     ← alleen als er gefilterd wordt
┌ kaart ───────────────────────────────────────────────────────────────┐
…
```

- Kop "Cursusbibliotheek". De knop "Nieuwe cursus" staat alleen bij "Mijn cursussen" (zelfde venster als
  nu).
- Tabbladen (`role="tablist"`, `aria-label="Cursussen"`):
  - `data-test="tab-mine"` "Mijn cursussen", `data-test="tab-taken-over"` "Overgenomen",
    `data-test="tab-discover"` "Ontdekken";
  - aantal als klein label zonder haakjes in `data-test="tab-count"` binnen het tabblad; geen aantal
    tijdens laden of na een fout;
  - teller van meldingen op "Overgenomen" in `data-test="tab-notice-count"` (zelfde getal en tekst als
    het menu);
  - toegankelijke naam bijvoorbeeld "Mijn cursussen, 3 cursussen"; pijl links/rechts, Home, End.
- Tabpaneel `role="tabpanel"` met het open tabblad. Link: `?tab=mine|taken-over|discover`; wisselen is
  `router.push`. Onbekend of leeg: onthouden tabblad, anders `mine` (`router.replace`).
- Laden per tabblad: "Cursussen laden…"; fout: de bestaande tekst van dat tabblad met "Opnieuw".

### Werkbalk (`LibraryToolbar.vue`, alle tabbladen)

| Onderdeel | Mijn cursussen | Overgenomen | Ontdekken |
| --- | --- | --- | --- |
| Zoekveld (`data-test="search"`) | naam, beschrijving | naam, beschrijving, eigenaar | naam, beschrijving, eigenaar |
| Soort video (`data-test="video-mode-filter"`) | ✓ | ✓ | ✓ |
| Status (`data-test="status-filter"`): Alle statussen, Concept, Gepubliceerd, Gepubliceerd met wijzigingen | ✓ | – | – |
| Organisatie-chip (`data-test="owner-filter"`), gezet door klik op de eigenaar | – | ✓ | ✓ |
| Sorteren (`data-test="sort"`) | – (laatst bewerkt eerst) | – (op naam) | ✓ (bestaande keuzes) |

- De werkbalk staat er alleen als het tabblad cursussen heeft.
- Bij een zoekterm of filter: `data-test="result-count"` "N van M cursussen" (`aria-live="polite"`).
- Geen resultaten: `data-test="no-results"` "Geen cursussen gevonden" met `data-test="clear-filters"`
  "Zoekterm en filters wissen".

### Tabblad "Mijn cursussen" (`MyCoursesTab.vue`)

- De kaarten van spec 015 voor eigen cursussen en eigen kopieën (`li.row`), alles zoals nu op
  "Cursussen": klik → editor, verwijderknop met dezelfde bevestiging, meta "bewerkt …" en
  beschikbaarheid.
- Nieuw meta-item bij een cursus die is overgenomen: "Overgenomen door 1 organisatie" / "… N
  organisaties" in `data-test="course-receivers"`, met de namen in `title` en `aria-label`
  ("Overgenomen door: Zwemclub De Dolfijn, Reddingsbrigade Noordwijk").
- Leeg: `data-test="empty-mine"` "Er zijn nog geen eigen cursussen." met "Nieuwe cursus"
  (`data-test="empty-new-course"`) en "Ontdek cursussen" (`data-test="empty-discover"`, naar
  `?tab=discover`).

### Tabblad "Overgenomen" (`TakenOverTab.vue`)

- De kaarten van overgenomen cursussen (`li.row[data-test="taken-over-row"]`), op naam, met de bestaande
  meldingen en het venster `TakenOverCourseDialog`, zoals nu.
- `?open=<courseId>` opent het venster van die cursus en wordt daarna uit de link gehaald
  (`router.replace`). Onbekend id: niets openen, geen foutmelding.
- Leeg: `data-test="empty-taken-over"` "Je hebt nog geen cursussen van andere organisaties overgenomen."
  met "Ontdek cursussen".

### Tabblad "Ontdekken" (`DiscoverTab.vue`)

- Alleen cursussen van andere organisaties, als kaart (`li.row[data-test="library-course"]`), gesorteerd
  zoals gekozen (standaard nieuwste publicatie eerst):
  1. thumbnail, naam met `VideoModePill`, herkomst met icoon `globe`: "Gedeeld door <organisatie>"
     (`data-test="shared-by"`); klik op de naam van de organisatie zet het organisatiefilter;
  2. logo van de eigenaar (`owner.logoUrl`, anders het standaardlogo);
  3. "Op de Quest: versie N · <datum>", daaronder "N video’s · N vragen"; bij een al overgenomen cursus
     "Al overgenomen" (`data-test="already-taken-over"`, icoon `check`) en de knop "Bekijken"
     (`data-test="view-taken-over"`, naar `?tab=taken-over&open=<courseId>`);
  4. de beschrijving.
- Klik op de kaart (niet op een knop of link): het cursusvenster `CourseLibraryDetailsDialog` zoals nu.
- In het venster heet de link bij een overgenomen cursus "Bekijken" en gaat naar hetzelfde adres.
- Leeg: `data-test="empty-discover-list"` "Er zijn nog geen cursussen die andere organisaties delen."

## Onthouden

- Bij elke wijziging van tabblad of filter schrijft de store naar `sessionStorage`
  (`courseLibrary:<organisationId>`). Bij het openen van de pagina leest hij die terug.
- Uitloggen wist de sleutel.

## Overige links

- `/courses` → `/course-library?tab=mine`.
- Startroute `/` en de standaard na inloggen → `/course-library`.
- "Terug naar cursussen" in de editor (`CourseEditor.vue`) en "Terug naar cursussen" in `EditorView.vue`
  → `/course-library`, met de tekst "Terug naar de cursusbibliotheek".
- `VideosView.vue`: kop "Videobibliotheek".

## Verdwijnt

- `CoursesView.vue` en de route-component voor `/courses`.
- In de bibliotheek: de keuze "Alle cursussen / Eigen cursussen / Van andere organisaties"
  (`ownership-*`), het label "Toegevoegd" (`course-added`), en in het venster het deel voor eigen
  cursussen (`details-receivers` e.d.); die informatie staat nu op de kaart in "Mijn cursussen".
