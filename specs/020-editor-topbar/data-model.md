# Data model: Duidelijke topbar in de cursuseditor

**Feature**: [spec.md](spec.md) | **Research**: [research.md](research.md)

Geen nieuwe tabellen, velden of migratie. Het ERD verandert niet.

## Course (bestaand)

| Veld | Waarden | Verandering |
|------|---------|-------------|
| `visibility` | `private` (standaard), `selective`, `public` | Mag nu ook wijzigen als er geen live versie is. |
| `parentCourseId` | id of `null` | Geen. Is hij gevuld (eigen kopie), dan blijft alleen `private` toegestaan. |

`CourseAccess` bevat, zoals nu, alleen rijen bij `selective`: actieve organisaties, niet de eigenaar.

**Regel**: een andere organisatie ziet een cursus alleen als die live is én de beschikbaarheid het toestaat.
De tweede voorwaarde alleen is nooit genoeg.

## Afgeleide waarden in de frontend

### Beschikbaarheidsstatus (`lib/availability.js`)

| `visibility` | Naam | Icoon | Kleur |
|--------------|------|-------|-------|
| `private` | Privé | `private.svg` | `#3f434a` |
| `selective` | Selectief | `selective.svg` | `#1e4570` |
| `public` | Publiek | `public.svg` | `#24533a` |

### Indicator "nog te doen"

| Open punten | Toont | Toegankelijke naam |
|-------------|-------|--------------------|
| 0 | vinkje | Cursus is compleet |
| 1 | rode cirkel "1" | 1 punt nog te doen |
| 2–99 | rode cirkel met aantal | N punten nog te doen |
| 100 of meer | rode cirkel "99+" | N punten nog te doen (echte aantal) |
