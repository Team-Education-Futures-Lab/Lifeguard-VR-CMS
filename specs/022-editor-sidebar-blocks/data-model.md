# Data Model: Sidebar en blokken van de cursuseditor

**Feature**: [spec.md](spec.md) | **Research**: [research.md](research.md)

**Er is geen wijziging aan het datamodel, de API of het ERD, en geen migratie.** Dit document legt vast welke
bestaande gegevens de schermen gebruiken en welke toestanden daaruit volgen.

## Blok in de editor (bestaand, `lib/course.js`)

| Gegeven | Geldt voor | Gebruik in deze feature |
|---|---|---|
| `type` | alle | bepaalt naam, kleur en icoon (R2) |
| `videoId`, `next` | videoblok | gekozen video; cirkel met plusje alleen bij `next === null` |
| `question`, `answers` | vraagblok | vraagtekst en antwoorden |
| `feedback` | vraagblok | niet zichtbaar; blijft gelezen en ongewijzigd meegestuurd (R5) |

`course.startId` wijst het startonderdeel aan; hooguit één blok.

## Antwoord (bestaand)

| Gegeven | Regel |
|---|---|
| `correct` | precies één antwoord per vraagblok is `true`; `setCorrect` en `removeAnswer` bewaken dat |
| `target` | volgend blok of `null` ("Geen volgend onderdeel") |

## Regel in het "Gaat naar"-menu (afgeleid)

| Gegeven | Bron |
|---|---|
| `id` | het blok, of `null` voor "Geen volgend onderdeel" |
| `type` | bloktype, voor icoon en kleur |
| `label` | `nodeLabel` |

Volgorde: eerst "Geen volgend onderdeel", daarna de blokken in de volgorde van `ed.ordered`. Een videoblok staat niet in zijn
eigen menu.

## Upload (bestaand, `stores/uploads.js`)

```text
queued → uploading ⇄ retrying → verifying → done
              └──────────┴──────────┴→ rejected | expired
```

| Toestand | In de videolijst | Te kiezen | Actie |
|---|---|---|---|
| `queued` | naam en "Wacht…" | nee | Verwijderen uit wachtrij |
| `uploading` | voortgangsbalk en percentage | nee | Annuleren |
| `retrying` | voortgangsbalk en "Verbinding verbroken, opnieuw proberen…" | nee | Annuleren |
| `verifying` | volle balk en "Video wordt gecontroleerd…" | nee | geen |
| `done`, nog niet in de geladen lijst | "Toegevoegd aan de bibliotheek" | nee | geen |
| `done`, in de geladen lijst | gewone regel van de video | ja, als het soort video past | kiezen |
| `rejected`, `expired` | oorzaak en wat te doen | nee | Sluiten |

Een upload hoort niet bij een blok: elk videoblok toont dezelfde uploads.
