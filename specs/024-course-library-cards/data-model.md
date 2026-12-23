# Data model: Cursusbibliotheek: duidelijk overnemen en beschikbaarheid op de card

**Feature**: [spec.md](spec.md) | **Research**: [research.md](research.md)

De database en de API veranderen niet: geen migratie, geen nieuwe route en geen ERD-wijziging.

## Gebruikte gegevens

| Gegeven | Bron | Gebruik |
|---|---|---|
| `visibility` | lijst met eigen cursussen | knop op de card, ook bij een concept |
| `basedOn` | lijst met eigen cursussen | gevuld = eigen kopie, dus vast op Privé |
| `availability.accessOrganisations` | `GET /courses/:id` | aangevinkte organisaties |
| `receivers`, `publication` | `GET /courses/:id` | wie toegang verliest; `publication` leeg = niet gepubliceerd |
| `references` | store `courseReferences` | bepaalt of een gedeelde cursus is overgenomen |

Bij een cursus van een andere organisatie geeft de server geen `visibility`; de card toont daar dus niets.

## Knop om over te nemen

| Van | Gebeurtenis | Naar |
|---|---|---|
| `idle` | klik | `busy`; een oude fout verdwijnt |
| `busy` | klik | `busy`, er gebeurt niets |
| `busy` | gelukt (`done`) | `done`, met animatie |
| `busy` | collega was eerder (`already`) | `done`, zonder animatie |
| `busy` | mislukt (`failed`) | `idle`, met uitleg |
| `busy` | niet meer gedeeld (`unavailable`) | venster dicht, melding, lijst opnieuw geladen |
| venster opent, cursus is overgenomen | – | `done`, zonder animatie |
| venster opent, overnemen is nog bezig | – | `busy` |

## Beschikbaarheid op de card

| Keuze | Gevolg |
|---|---|
| dezelfde (Privé of Publiek) | niets |
| ruimer, naar Publiek | meteen bewaren; zo nodig eerst de bestaande vraag over video's |
| Selectief | organisaties kiezen, daarna bewaren |
| iemand verliest toegang | eerst de bestaande bevestiging |

Na bewaren verandert in de lijst alleen `visibility` van die cursus. `updatedAt` blijft gelijk, dus de volgorde ook.
