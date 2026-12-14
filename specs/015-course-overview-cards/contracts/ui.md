# UI-contract: Cursusoverzicht – elke cursus als dezelfde kaart

**Feature**: [../spec.md](../spec.md) | **Plan**: [../plan.md](../plan.md)

> **Gewijzigd in spec 018** ([../../018-editor-library-polish/contracts/ui.md](../../018-editor-library-polish/contracts/ui.md) §4):
> het herkomsticoon op de kaart is 18 px (was 13 px); plek en tekst zijn gelijk gebleven. Dezelfde
> iconen staan nu ook in de kop van de editor, de vensters van de cursusbibliotheek en bij video's.

Teksten zijn Nederlands en volgen de spec; code en `data-test`-namen Engels.

## Pagina "Cursussen" (`/courses`, `CoursesView.vue`)

- Bredere pagina (`.page.page-wide`, max. 1180 px). Kop, knop "Nieuwe cursus", het venster "Nieuwe
  cursus", laden ("Cursussen laden…"), fout ("De cursussen konden niet worden geladen." + "Opnieuw") en de
  lege staat met `data-test="library-hint"` blijven zoals nu.
- Sectie eigen cursussen (eigen cursussen en eigen kopieën samen), sortering zoals nu (laatst bewerkt
  eerst). Daaronder de kop "Overgenomen cursussen" (`data-test="taken-over-section"`), op naam.
- Elke cursus is een `<li class="row">` in een `<ul class="list">` met daarin één `CourseCard`. Een
  overgenomen cursus heeft op de `li` `data-test="taken-over-row"`.

## Kaart (`CourseCard.vue`)

### Indeling breder dan 900 px

```text
┌──────────────────────────────────────────────────────────────────────────────────────────────┐
│ ┌──────────┐            │        │ Op de Quest: versie 3 · 30 nov.   │ Herken een muistroom    │  🗑 │
│ │thumbnail │            │ [logo] │ ⓘ Nieuwe versie beschikbaar (v4) │ en haal een zwemmer     │     │
│ └──────────┘            │        │ 3 video's · 2 vragen              │ veilig uit het water. … │     │
│ Redden bij stroming 360°│        │ bewerkt 2 dagen geleden · Algemeen│                         │     │
│ ⛓ Overgenomen van …     │        │                                   │                         │     │
└──────────────────────────────────────────────────────────────────────────────────────────────┘
  kolom 1 (176 px)          2 (88)    3 (min. 200 px, 1fr)                4 (min. 240 px, 1,3fr)   acties
```

1. **Thumbnail en titel**: afbeelding 160 × 80 px (2 : 1, `object-fit: cover`, `loading="lazy"`); zonder
   afbeelding of bij een laadfout de vervangende afbeelding (vlak `--surface-2` met icoon `film`).
   Daaronder de naam (vet, één regel, beletselteken, `title` met de volledige naam) met `VideoModePill`, en
   de herkomst: icoon (`aria-hidden`) plus tekst, één regel:
   - eigen cursus: icoon `building`, "Eigen";
   - eigen kopie: icoon `copy`, "Gebaseerd op <cursus> van <organisatie>" in `data-test="based-on"`;
   - overgenomen: icoon `link`, "Overgenomen van <organisatie>" in `data-test="taken-over-pill"` (precies
     deze tekst, het icoon staat buiten het element).
2. **Logo**: vak van 72 × 48 px, `object-fit: contain`, gecentreerd; `alt` "Logo <organisatie>". Bij een
   laadfout of `null`: het standaardlogo (`/default-logo.png`).
3. **Quest-status**:
   - eigen cursus en eigen kopie: `PublicationStatus compact` (ongewijzigd, `data-test="publication-status"`);
   - overgenomen: "Op de Quest: versie N · <datum>" en daaronder de bestaande melding met
     `data-test="withdrawn"`, `"new-version-notice"` of `"newer-version"` (teksten uit
     `lib/courseReference.js`, ongewijzigd);
   - daaronder klein (`--muted`, 0,8 rem): "N video’s · N vragen" (gekrulde apostrof; enkelvoud "video",
     "vraag"); bij eigen cursussen en eigen kopieën erachter " · bewerkt <tijd> geleden", en bij een
     gepubliceerde cursus op een eigen regel de beschikbaarheid in `data-test="course-availability"`.
4. **Beschrijving**: hoogstens drie regels (`line-clamp: 3`), `--muted`; volledige tekst in `title` en als
   tooltip bij toetsenbordfocus op de kaart (zie Toegankelijkheid). Geen beschrijving: leeg vak.

**Acties** (alleen eigen cursus en eigen kopie): knop met icoon `trash`, `title="Verwijderen"`,
`aria-label="<naam> verwijderen"`. Zichtbaar bij hover van de kaart en bij focus; altijd zichtbaar op een
aanraakscherm (`@media (hover: none)`). Klik: dezelfde bevestiging "Cursus verwijderen?" als nu; opent de
editor niet.

**Hoogte**: vast (doel ±140 px) breder dan 900 px; alle tekst wordt afgekapt zodat geen kaart hoger
wordt (SC-001).

### Indeling tot 900 px

Eén kolom in dezelfde volgorde: thumbnail (volle breedte tot max. 320 px), naam, herkomst, het logo
klein (32 px hoog) op een eigen regel, status met meldingen en tellers, beschrijving; verwijderknop
rechtsboven en altijd zichtbaar.
Geen vaste hoogte; niets valt buiten de kaart (SC-002).

### Klikken en toetsenbord

- De naam is het hoofdelement: `RouterLink` naar `/courses/:id` (eigen cursus, eigen kopie) of
  `<button type="button">` die het venster van de overgenomen cursus opent. Een `::after` bedekt de hele
  kaart, dus een klik ergens op de kaart doet hetzelfde. Eén tabstop per kaart (plus de verwijderknop).
- Een kaart van een overgenomen cursus bevat precies één knop.
- Focus: zichtbare focusring rond de hele kaart (`:focus-visible` op het hoofdelement).

### Toegankelijkheid

- De beschrijving is aan het hoofdelement gekoppeld met `aria-describedby`.
- Bij `:focus-visible` op het hoofdelement verschijnt de volledige beschrijving als tooltip boven de
  kaart (zelfde stijl als bij hover); de kaart zelf wordt niet hoger.
- Kleuren volgen de huisstijlvariabelen; tekst op `--brand`/`--brand-2` gebruikt `--brand-ink`/
  `--brand-2-ink`.

## Standaardhuisstijl (NRZ)

| Plek | Logo |
| --- | --- |
| Inlogpagina organisaties (`LoginView`) en beheerder (`AdminLoginView`) | `/default-logo-full.png` (staand, met tekst) |
| Navigatie beheeromgeving (`AdminLayout`, logo-tegel) | `/default-logo.png` (schild) |
| Navigatie organisatie zonder eigen logo (`OrganisationLayout`, `OrgLogo onBrand`) | `/default-logo.png` op de witte tegel |
| Huisstijlinstellingen, voorbeeld standaardlogo | `/default-logo.png` |
| Kaart, eigenaar zonder eigen logo | `/default-logo.png` |

Kleuren zonder eigen waarden: `--brand` `#0E4194`, `--brand-2` `#009FE3`. Tekstkleur op een vlak in de
huisstijlkleur: wit of `#111418`, wat het meeste contrast geeft (`inkFor`). Tekst in de tweede kleur op
een licht vlak gebruikt `--brand-2-text`.
