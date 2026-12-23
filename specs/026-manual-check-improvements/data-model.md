# Data model: Verbeteringen na de handmatige controle, deel 1

**Feature**: [spec.md](spec.md) | **Research**: [research.md](research.md)

Het datamodel verandert niet: geen migratie en geen ERD-wijziging. Hieronder staat wat er wordt afgeleid of alleen op het scherm bestaat.

## Gebruik door andere organisaties (afgeleid, niet bewaard)

Bepaald bij elk verzoek dat de beschikbaarheid van een video wijzigt (research R1, R2).

**Organisatie gebruikt de video** als er een cursus is waarvoor alles geldt:

| Gegeven | Regel |
|---|---|
| `OrganisationCourse.isOwner` | `true`: de organisatie is eigenaar. Overgenomen cursussen (`false`) tellen niet; eigen kopieën wel. |
| `Course.deletedAt` | leeg |
| `Organisation.deletedAt` | leeg |
| `CourseVersion` met een `CourseStep` met deze `videoId` | het concept (`publishedAt` leeg) of de live versie (`liveVersions`) |

**Organisatie verliest de toegang** als ze niet de eigenaar van de video is, en:

| Nu | Straks | Verliest de toegang |
|---|---|---|
| Publiek | Publiek | nee |
| Publiek | Selectief | als ze niet gekozen is |
| Publiek | Privé | ja |
| Selectief, gekozen | Selectief | als ze niet meer gekozen is |
| Selectief, gekozen | Privé | ja |
| Selectief, gekozen | Publiek | nee |
| Selectief niet gekozen, of Privé | alles | nee, ze had geen toegang |
| De eigenaar van de video is verwijderd | alles | nee, niemand ziet die video nog |

`organisationCount` = het aantal organisaties waarvoor beide gelden. Elke organisatie telt één keer.

## Upload (in het geheugen van het tabblad)

De velden van `uploads.items` blijven gelijk. Wat verandert:

| Status | Vóór | Na |
|---|---|---|
| `done` | verdwijnt 5 seconden nadat alles gelukt is | blijft staan |
| `rejected`, `expired` | blijft tot de gebruiker de regel sluit | gelijk |
| geannuleerd | verdwijnt meteen | gelijk |

De hele lijst verdwijnt bij verversen, bij elk uitloggen en als een andere organisatie in hetzelfde tabblad inlogt.

**Uploadvenster**:

| Van | Gebeurtenis | Naar |
|---|---|---|
| dicht | gebruiker voegt een upload toe, of een upload mislukt | open |
| dicht | klik op de knop | open, sluit niet vanzelf |
| open | alle uploads gelukt | open, sluit na 5 seconden |
| open, telt af | klik op de knop | dicht, de klok stopt |
| open, telt af | nieuwe upload | open, de klok stopt |
| open | klik op de knop of "Sluiten", of de laatste regel verdwijnt | dicht |

## Tekst op een kaart

| Gebeurtenis | Tekst | Markering |
|---|---|---|
| Enter in een titel | bewaard als hij gewijzigd is | nergens, tot een toets of een beweging van de muis |
| Lege titel | de oude titel, zonder melding | zoals bij verlaten of Enter |
| Lege beschrijving van een cursus | de oude beschrijving, met de uitleg van nu | gelijk |
| Bewaren mislukt, geen netwerk | blijft staan in het veld | melding "geen internetverbinding" |
| Bewaren mislukt, andere oorzaak | blijft staan in het veld | algemene melding |
