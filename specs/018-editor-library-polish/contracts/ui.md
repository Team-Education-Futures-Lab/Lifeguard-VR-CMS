# UI-contract: Kleine verbeteringen in de cursus-editor en de bibliotheken

**Feature**: [spec.md](../spec.md) | **Plan**: [plan.md](../plan.md) | **Research**: [research.md](../research.md)

Geen wijziging aan de API (`specs/*/contracts/api.md` blijven gelden). Dit contract legt vast wat de
gebruiker ziet en waar de tests op letten (`data-test`).

## 1. Kop van de editor

> Rijen 5 tot en met 9 en de plek van de prullenbak (6a) zijn vervangen door
> [specs/020 ui.md](../../020-editor-topbar/contracts/ui.md): geen weergaveknoppen meer, "Opslaan" in plaats van
> "Opslaan als concept", en "Canvas ordenen" rechtsonder op het canvas.
>
> Rijen 1, 2, 4 en 6a zijn vervangen door [specs/021 ui.md](../../021-publish-title-menu/contracts/ui.md): de terugknop
> "Cursusbibliotheek", het titelmenu met de beschikbaarheid in plaats van het herkomsticoon, één publiceerknop, en
> verwijderen in het titelmenu.

Van links naar rechts (spec, "Indeling van de kop"):

| # | Onderdeel | Gedrag | `data-test` |
| --- | --- | --- | --- |
| 1 | Terug | ongewijzigd | – |
| 2 | Menu bij de naam (knop) | herkomsticoon (18 px, `title` en `aria-label` = herkomsttekst) + naam (afgekapt, max. 340 px, `title` = volledige naam) + pijltje. Opent het menu (§2). `aria-haspopup="menu"`, `aria-expanded`. | `course-menu` (knop), `editor-origin` (icoon) |
| 3 | Label 360°/Plat | ongewijzigd | `editor-video-mode` |
| 4 | Publicatiestatus + publicatiemenu | ongewijzigd; de knop is altijd zo breed als het langste label van "Publiceren", "Wijzigingen publiceren" en "Bezig…" | `publish-menu` |
| 5 | Weergave | ongewijzigd | – |
| 6 | Ongedaan maken, Opnieuw | ongewijzigd | – |
| 6a | Cursus verwijderen | rode prullenbak, alleen icoon; `title` en `aria-label` "Cursus verwijderen"; opent de bevestiging (§3); `disabled` zolang opgeslagen of gepubliceerd wordt | `delete-course` |
| 7 | Controlestatus | altijd zo breed en hoog als het breedste van "Cursus is compleet" en "99 nog te doen" | `complete` / `todo` |
| 8 | Canvas ordenen | ongewijzigd | `tidy` |
| 9 | Opslaan | altijd zo breed als het langste van "Opslaan als concept", "Opslaan…" en "Opgeslagen" | `save` |
| – | Melding na opslaan | label direct onder de knop Opslaan, rechts uitgelijnd, over de bovenrand van het canvas; neemt geen plek in de rij; tekst en duur ongewijzigd (2,5 s); `role="status"`, `aria-live="polite"` op een element dat altijd bestaat | `saved-flash` |

Weg uit de kop: de losse tekst "Gebaseerd op …" (`editor-based-on` verdwijnt; de tekst staat in het
`title`/`aria-label` van `editor-origin` en bovenaan het menu).

Regels:
- Vóór, tijdens en na opslaan en publiceren verschuift geen onderdeel meer dan 1 px en blijft de hoogte van
  de kop gelijk, bij 1024, 1280, 1440 en 1920 px (SC-002).
- Er komt één knop bij: de prullenbak (SC-006, gewijzigd na de handmatige test).

## 2. Menu bij de naam

> Vervangen door het titelmenu in [specs/021 ui.md](../../021-publish-title-menu/contracts/ui.md).

`role="menu"`, `data-test="course-menu-list"`.

| Regel | Rol | Tekst | Gedrag | `data-test` |
| --- | --- | --- | --- | --- |
| 1 | `presentation` | herkomsticoon (16 px, decoratief) + herkomsttekst ("Eigen" of "Gebaseerd op <cursus> van <organisatie>", afgekapt, `title` = volledige tekst) | niet klikbaar | `course-menu-origin` |
| 2 | `menuitem` | "Naam en beschrijving…" | opent het bestaande venster "Naam en beschrijving" | `course-menu-settings` |

Toetsenbord: Enter/Spatie op de knop opent het menu en zet de focus op het eerste menu-item; pijl
omlaag/omhoog gaan tussen de items (met omlopen; er is nu één item), Escape sluit en zet de focus terug op de knop; Tab sluit
het menu. Klik buiten het menu sluit het.

## 3. Bevestiging bij verwijderen (editor en "Mijn cursussen")

Eén functie (`confirmAndDeleteCourse`), dezelfde tekst op beide plekken (data-model.md, "Bevestiging bij
verwijderen"). Venster: het bestaande bevestigingsvenster, titel "Cursus verwijderen?", knoppen
"Annuleren" en "Verwijderen" (gevaar).

| Uitkomst | "Mijn cursussen" | Editor |
| --- | --- | --- |
| Verwijderen gelukt | kaart weg, aantal −1, melding "Cursus verwijderd" (ongewijzigd) | naar `/course-library?tab=mine`, zonder vraag over niet-opgeslagen wijzigingen; melding "Cursus verwijderd" |
| Annuleren | niets | blijft in de editor, wijzigingen blijven |
| Fout | melding van de server (ongewijzigd) | blijft in de editor, melding van de server |

## 4. Herkomsticonen

| Plek | Icoon | Tekst | Grootte | `data-test` |
| --- | --- | --- | --- | --- |
| Kaart (`CourseCard`) | gebouw / kopie / link / wereldbol | zichtbaar (ongewijzigd) | 18 px | bestaande |
| Kop van de editor | gebouw / kopie | tooltip + schermlezer | 18 px | `editor-origin` |
| Menu bij de naam | gebouw / kopie | zichtbaar | 16 px | `course-menu-origin` |
| Venster gedeelde cursus | wereldbol | "Gedeeld door " + organisatie (knop die filtert, zoals nu de pil) | 18 px | `library-origin` |
| Venster overgenomen cursus | link | "Overgenomen van <organisatie>" | 18 px | `taken-over-pill` (bestaand, krijgt het icoon) |
| Videobibliotheek, venster van een video (`OwnerPill`) | gebouw (eigen) / wereldbol (andere organisatie) | in de pil: "Eigen" of de naam (ongewijzigd) | 14 px | `owner` (bestaand) + `owner-icon` |
| Videokeuze in de editor | gebouw / wereldbol | in het label: "Eigen" of de naam (ongewijzigd) | 13 px | `owner-icon` |

- In beide vensters staat de herkomst op de eerste regel onder de titel, vóór het label 360°/Plat.
- Het icoon is decoratief (`aria-hidden="true"`) waar de tekst zichtbaar ernaast staat; anders
  `role="img"` met `aria-label` en `title` = herkomsttekst.
- De pil in de videobibliotheek blijft klikbaar om op de organisatie te filteren.

## 5. Zoeken op soort video

Zoekvelden: videobibliotheek, "Mijn cursussen", "Overgenomen", "Ontdekken", videokeuze in de editor.
Placeholder en `aria-label` ongewijzigd.

| Zoekterm | Vindt (naast naam, beschrijving, organisatie) |
| --- | --- |
| "plat", "platte", "PLAT", "pla" | platte video's en cursussen |
| "360", "360°", "360 °", "360 graden", "graden" | 360°-video's en cursussen, ook cursussen zonder video's |

Zoeken én filters moeten allebei passen (ongewijzigd).

## 6. Lange namen

| Plek | Afkappen | `title` |
| --- | --- | --- |
| Blok op het canvas (`VideoNode`) | 2 regels | volledige naam |
| Videokeuze: gekozen video en keuzes | 2 regels | volledige naam |
| Lijstweergave: naam en "Verder bij “…”" | 1 regel | volledige tekst |
| "Gaat naar"-menu ([specs/022 ui.md](../../022-editor-sidebar-blocks/contracts/ui.md); het verbindmenu toont geen bestaande blokken meer) | 1 regel | volledige naam |
| Naam van de cursus en herkomsttekst in de kop en het menu | 1 regel | volledige tekst |
| Meldingen over een video die niet meer beschikbaar is | de naam 1 regel binnen de melding, of de melding breekt af binnen zijn vak | volledige naam |

Geen horizontale schuifbalk in de pagina, het paneel of het venster van een onderdeel, bij 1024–1920 px
(SC-001).
