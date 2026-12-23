# Data model: Videobibliotheek: slepen, uploaden en aanpassen op de card

**Feature**: [spec.md](spec.md) | **Research**: [research.md](research.md)

De database verandert niet: geen migratie en geen ERD-wijziging. Dit document beschrijft welke gegevens het scherm gebruikt en
welke toestanden er zijn.

## Video (bestaand, uit de API)

| Veld | Gebruik op de card | Regel |
|---|---|---|
| `name` | titel | 1–255 tekens na weghalen van spaties aan de randen |
| `description` | beschrijving | 0 tot `descriptionMaxLength` tekens (standaard 1000); leeg wordt `null` |
| `durationSeconds`, `fileSizeBytes`, `videoMode` | duur, grootte, 360° of plat | alleen lezen |
| `owner.isOwn` | wel of niet aanpassen | komt van de server, op basis van de sessie |
| `visibility` | icoon | alleen aanwezig bij een eigen video |
| `accessOrganisations` | aangevinkte organisaties | alleen in de details van een eigen selectieve video |
| `uploadedAt` | niet meer gebruikt in de videobibliotheek | blijft bestaan voor beheer en de volgorde in de editor |

Tekens tellen gebeurt per Unicode-teken, gelijk aan de server.

## Stap in het venster "Video toevoegen"

| Veld | Beginwaarde |
|---|---|
| `file` | het gekozen bestand |
| `name` | bestandsnaam zonder `.mp4`, hooguit 255 tekens |
| `description` | leeg |
| `availability` | `{ visibility: 'private', accessOrganisationIds: [] }` |
| `check` | `checking` → `ok`, `unknown` of `invalid` met reden |
| `preview` | voorbeeldbeeld, als de browser dat kan maken |

"Uploaden" mag als `check` `ok` of `unknown` is en, bij Selectief, minstens één organisatie is gekozen.

```text
[gekozen] --Uploaden--> upload in de store, volgende stap
[gekozen] --prullenbak--> weg, volgende stap
geen stap meer over --> venster sluit
```

## Upload (bestaand, `stores/uploads.js`)

| Toestand | Betekenis | Telt als |
|---|---|---|
| `queued` | wacht op de vorige | bezig |
| `uploading` | wordt verstuurd | bezig |
| `retrying` | verbinding weg, probeert opnieuw | bezig |
| `verifying` | verstuurd, server controleert | bezig |
| `done` | staat in de bibliotheek | gelukt |
| `rejected` | geweigerd of mislukt, met reden | mislukt |
| `expired` | sessie verlopen | mislukt |

Annuleren haalt de regel weg.

**Wijzigingen in de store**

| Erbij | Betekenis |
|---|---|
| `addedByUserCount` | loopt op bij elke toevoeging door de gebruiker |
| `failedCount` | loopt op bij elke overgang naar `rejected` of `expired`, ook bij weigeren vóór het versturen |
| `refusals` | geweigerde bestanden: `{ id, fileName, message }` |
| `registerUploader`, `chooseFiles`, `offerFiles` | koppeling met `VideoUploader` |
| `windowOpen` | het venster "Video toevoegen" is open; dan staan de weigeringen daarin |
| `clearRefusals` | haalt de weigeringen weg |
| `clearDone` | haalt gelukte regels weg |

| Weg | Reden |
|---|---|
| `noticeCount` | vervangen door de twee tellers hierboven |
| `rejections`, `dismissRejection` | losse melding vervalt |
| `registerFilePicker`, `openFilePicker` | vervangen door `registerUploader` en `chooseFiles` |

## Voortgangsvenster

| Van | Gebeurtenis | Naar |
|---|---|---|
| dicht | gebruiker voegt upload toe | open |
| dicht | upload mislukt | open |
| dicht | gebruiker klikt op het rondje en er staan uploads in | open |
| open | gebruiker sluit | dicht, uploads gaan door |
| open of dicht | alles 5 seconden gelukt | dicht, lijst leeg |
| open | laatste regel weg (annuleren of sluiten) | dicht |

## Tekst op de card (`InlineTextField`)

| Van | Gebeurtenis | Naar |
|---|---|---|
| tonen | klik, Enter of spatie op een eigen tekst | aanpassen |
| aanpassen | verlaten zonder wijziging, of Escape | tonen, oude tekst |
| aanpassen | verlaten met lege titel | tonen, oude tekst, met uitleg |
| aanpassen | verlaten met wijziging (titel ook Enter) | bewaren |
| bewaren | gelukt | tonen, kort "Opgeslagen" |
| bewaren | mislukt | aanpassen met getypte tekst en fout |
| fout | "Opnieuw proberen" | bewaren |
| fout | "Annuleren" of Escape | tonen, oude tekst |

"Leeg" is na weghalen van spaties aan de randen. Een `404` haalt de card weg, met de melding dat de video niet meer beschikbaar is.
