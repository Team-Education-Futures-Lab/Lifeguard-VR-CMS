# Data model: Kleine verbeteringen in de cursus-editor en de bibliotheken

**Feature**: [spec.md](spec.md) | **Plan**: [plan.md](plan.md)

Geen wijziging aan de database: geen nieuwe tabellen, kolommen of migraties. Het ERD verandert niet. Ook
de antwoorden van de API veranderen niet; alles hieronder wordt in de browser afgeleid van gegevens die de
pagina's al hebben.

## Herkomst (alleen in de browser, `frontend/src/lib/origin.js`)

Eén object voor elke plek met een herkomsticoon:

| Veld | Type | Betekenis |
| --- | --- | --- |
| `kind` | `'own' \| 'copy' \| 'takenOver' \| 'shared'` | Soort herkomst |
| `icon` | `'building' \| 'copy' \| 'link' \| 'globe'` | Naam van het icoon in `Icon.vue`, altijd `ORIGIN_ICON[kind]` |
| `text` | string | Herkomsttekst voor tooltip, schermlezer of zichtbare tekst |

`ORIGIN_ICON = { own: 'building', copy: 'copy', takenOver: 'link', shared: 'globe' }` (ongewijzigd, verhuist
uit `lib/courseCard.js`).

Afleiding:

| Bron | Regel | `kind` | `text` |
| --- | --- | --- | --- |
| Cursus in de editor (`doc.basedOn`) | `basedOn` leeg | `own` | "Eigen" |
| Cursus in de editor (`doc.basedOn`) | `basedOn` gevuld | `copy` | `basedOnText(basedOn)`: "Gebaseerd op <cursus> van <organisatie>" |
| Kaart (`lib/courseCard.js`) | ongewijzigd (`fromOwnCourse`, `fromReference`, `fromLibraryCourse`) | `own`/`copy`/`takenOver`/`shared` | ongewijzigd |
| Venster gedeelde cursus | altijd (Ontdekken toont alleen cursussen van anderen) | `shared` | "Gedeeld door <organisatie>" |
| Venster overgenomen cursus | altijd | `takenOver` | "Overgenomen van <organisatie>" |
| Video (`video.owner`) | `owner.isOwn === true` | `own` | "Eigen" |
| Video (`video.owner`) | anders | `shared` | `owner.name` |

## Soort video bij zoeken (`frontend/src/lib/videoLibrary.js`)

| Soort | Zoekwoorden | Gebruikt door |
| --- | --- | --- |
| `'360'` | "360°", "360 graden" | `filterVideos`, `filterCourses` |
| `'flat'` | "plat", "platte" | `filterVideos`, `filterCourses` |

- Vergelijken na `normalizeForSearch` en zonder spaties aan beide kanten; een zoekwoord past als het de
  zoekterm bevat.
- Soort van een cursus: `effectiveVideoMode(course.videoMode)` (`lib/videoMode.js`): `'flat'` blijft
  `'flat'`, al het andere (ook `null`, een cursus zonder video's) is `'360'`. Dezelfde regel voor het filter
  "Soort video" en voor zoeken (FR-012).

## Bevestiging bij verwijderen (`frontend/src/lib/courseDelete.js`)

Invoer `{ id, name, status, visibility, receiverCount }`:

| Veld | "Mijn cursussen" (lijst) | Editor |
| --- | --- | --- |
| `id` | `course.id` | `props.doc.id` |
| `name` | `course.name` | `course.name` in de editor (ook niet opgeslagen) |
| `status` | `course.status` | `ed.publication.status` |
| `visibility` | `course.visibility` | `ed.availability.visibility` |
| `receiverCount` | `course.receiverCount` | `ed.receivers.length` |

Tekst (ongewijzigd ten opzichte van `MyCoursesTab.vue`, in deze volgorde, met een spatie ertussen):

1. `status` gevuld en niet `'draft'`: "“<naam>” wordt verwijderd. Deze cursus is gepubliceerd. Na
   verwijderen is hij niet meer te downloaden op de VR-brillen."; anders "“<naam>” wordt verwijderd."
2. `visibility` gevuld en niet `'private'`: "Andere organisaties zien hem dan ook niet meer in de
   cursusbibliotheek."
3. `receiverCount > 0`: `receiversSentence(receiverCount)`.

Titel "Cursus verwijderen?", knop "Verwijderen" (gevaar), daarna de melding "Cursus verwijderd"; bij een
fout de melding van de server.

## Toestand van de kop (alleen in de editor)

| Toestand | Waar | Effect |
| --- | --- | --- |
| `ed.saving` | `context.js` | knop Opslaan "Opslaan…"; prullenbak "Cursus verwijderen" uit |
| `ed.publishing` | `context.js` | knop publicatiemenu "Bezig…"; prullenbak "Cursus verwijderen" uit |
| `savedFlash` | `CourseEditor.vue` | melding onder de knop Opslaan (2,5 s), neemt geen plek in de rij |
| `leaving` (nieuw) | `CourseEditor.vue` | na geslaagd verwijderen: geen vraag over niet-opgeslagen wijzigingen bij vertrek |
