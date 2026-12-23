# Data model: Verbeteringen na de handmatige controle, deel 2

**Feature**: [spec.md](spec.md) | **Research**: [research.md](research.md)

Het datamodel verandert niet: geen migratie en geen ERD-wijziging. Hieronder staat wat er wordt afgeleid of alleen op het scherm bestaat.

## Eigen kopie van een publieke cursus (afgeleid, niet bewaard)

`hasCopy` is waar als er minstens één cursus is waarvoor alles geldt (research R3):

| Gegeven | Regel |
|---|---|
| `Course.parentCourseId` | het id van de publieke cursus |
| `Course.deletedAt` | leeg |
| `OrganisationCourse` | van de organisatie uit de sessie, met `isOwner` waar |

Titel, status en aantal kopieën maken niet uit. Bij een eigen cursus is er geen `hasCopy`.

**Wat de gebruiker ziet in "Publieke cursussen"**:

| Overgenomen | `hasCopy` | Kaart | Bij openen |
|---|---|---|---|
| nee | nee | geen label | venster zonder melding |
| nee | ja | label van de kopie | venster met melding |
| ja | nee of ja | "Al overgenomen" | venster van de overgenomen cursus, zoals nu |

## Open blok in de editor (in het geheugen)

`openBlock` bestaat zolang er een blok gekozen is (research R1):

| Veld | Betekenis |
|---|---|
| `key` | de sleutel van het blok bij het openen; verandert niet bij opslaan |
| `tasks` | de taken bij het openen of vernieuwen: `{ id, msg }`, in de volgorde van dat moment |

**Regel in de takenlijst** (afgeleid):

| Taak nu in de controle | Toestand | Tekst | Kleur |
|---|---|---|---|
| ja, niet rood gemarkeerd | open | actueel | oranje |
| ja, rood gemarkeerd na "Opslaan" | open | actueel | rood |
| nee | opgelost, met vinkje | de laatste | groen |

**Overgangen**:

| Gebeurtenis | Takenlijst |
|---|---|
| ander blok kiezen, of een blok terwijl er geen open is | vernieuwd |
| een taak kiezen in de bovenbalk of in "Nog niet klaar", ook van hetzelfde blok | vernieuwd |
| publiceren of bijwerken geweigerd omdat de cursus niet klaar is | vernieuwd |
| het blok verdwijnt en komt terug met "Ongedaan maken" of "Opnieuw" | vernieuwd |
| klik op het canvas op het blok dat al open is | blijft |
| taak opgelost, of terug | regel blijft, toestand wisselt |
| nieuwe taak | blijft; bovenbalk en blok tonen haar |
| "Opslaan", ook van een nieuw blok | blijft; id's krijgen hun nieuwe sleutel |
| opslaan of publiceren mislukt door een storing | blijft |
| zijbalk dicht | weg |

## Wijzigingen in de editor

| Waarde | Vergelijkt | Gebruikt door |
|---|---|---|
| `blocksDirty` (bestaand) | blokken met posities | "Opslaan", de vraag bij weggaan |
| `detailsDirty` (bestaand) | titel en beschrijving | automatisch opslaan |
| `dirty` (bestaand) | een van beide | de vraag bij weggaan, opslaan vóór publiceren |
| `contentDirty` (nieuw) | blokken zonder posities, titel en beschrijving | de publiceerknop |

**Publiceerknop**:

| Status van de server | `contentDirty` | Knop |
|---|---|---|
| `draft` | nee of ja | Niet gepubliceerd / Publiceren |
| `published` | nee, ook na een verplaatsing | Alles bijgewerkt / Gepubliceerd |
| `published` | ja | Niet bijgewerkt / Bijwerken |
| `published_changed` | nee of ja | Niet bijgewerkt / Bijwerken |

## Herkomst op een kaart

| Veld | Was | Wordt |
|---|---|---|
| `origin` | hele zin, zoals "Gedeeld door Brandweer Noord" | alleen de naam; leeg bij een eigen cursus of een onbekende naam |
| `originMeaning` | — | de woorden voor de naam ("Gedeeld door"), alleen voor schermlezers |
| `icon` | per soort | gelijk |
