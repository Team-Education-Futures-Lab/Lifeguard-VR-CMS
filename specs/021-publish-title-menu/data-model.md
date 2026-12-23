# Data model: Publiceerknop, titelmenu en terugknop

**Feature**: [spec.md](spec.md) | **Research**: [research.md](research.md)

Geen nieuwe tabellen, velden of migratie. Het ERD verandert niet.

## CourseVersion (bestaand)

| Veld | Regel | Verandering |
|------|-------|-------------|
| `name` | verplicht, getrimd, 1–255 tekens | Ook los van de blokken op te slaan, alleen in het concept |
| `description` | verplicht, getrimd, 1–1000 tekens | Idem |

Een gepubliceerde versie verandert nooit. `Course.updatedAt` wordt bijgewerkt bij het opslaan van titel of beschrijving,
zoals bij "Opslaan", en niet bij een andere beschikbaarheid.

## Toestand van de publiceerknop (afgeleid, `lib/publication.js`)

| Status van de server | Niet-opgeslagen wijzigingen | Toestand | Klein | Groot | Kleur | Tekst |
|---|---|---|---|---|---|---|
| `draft` | ja of nee | `off` | Niet gepubliceerd | Publiceren | `#18191c` | `#fff` |
| `published_changed` | ja of nee | `outdated` | Niet bijgewerkt | Bijwerken | `#f2a81d` | `#241800` |
| `published` | ja | `outdated` | Niet bijgewerkt | Bijwerken | `#f2a81d` | `#241800` |
| `published` | nee | `current` | Alles bijgewerkt | Gepubliceerd | `#135a63` | `#fff` |

Tijdens opslaan voor publicatie, publiceren en van de bril halen staat er groot "Bezig…", in de kleur van de toestand.

```text
off ──Publiceren──▶ current ──wijziging──▶ outdated ──Bijwerken──▶ current
 ▲                     │                       │
 └────Van bril halen───┴───────────────────────┘
```

Een wijziging terugdraaien tot de opgeslagen inhoud brengt `outdated` terug naar `current` als de server `published` meldt.

## Editorstatus (alleen in de browser)

| Waarde | Betekenis |
|--------|-----------|
| `blocksDirty` | `startId` of `nodes` wijkt af van wat is opgeslagen |
| `savedDetails` | laatst opgeslagen `{ name, description }`, zoals ze zijn opgeslagen (getrimd) |
| `detailsDirty` | een ingevuld veld wijkt, na trimmen, af van `savedDetails`; een leeg veld telt niet mee |
| `detailsState` | `idle`, `saving`, `saved` of `failed` |
| `dirty` | `blocksDirty` of `detailsDirty`; bepaalt de vraag bij het verlaten en de publiceerknop |
| `canSave` | `blocksDirty`, of `detailsDirty` met `detailsState = failed`; bepaalt "Opslaan" |

De geschiedenis voor ongedaan maken bevat alleen `startId` en `nodes`.

## Versieregel in het titelmenu

| Cursus | Tekst |
|--------|-------|
| Live | Versie N · 23 december 2026 om 14:05 (bestaande `formatPublishedAt`) |
| Niet live | Niet gepubliceerd |
