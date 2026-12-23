# UI-contract: Videobibliotheek: slepen, uploaden en aanpassen op de card

**Feature**: [../spec.md](../spec.md) | **Research**: [../research.md](../research.md) | **Data**: [../data-model.md](../data-model.md)

Namen tussen haakjes zijn `data-test`-namen. Bestaande namen blijven waar het onderdeel blijft.

## 1. API (ongewijzigd)

| Verzoek | Gebruik |
|---|---|
| `GET /api/organisation/videos` | de lijst |
| `GET /api/organisation/videos/:id` | actuele beschikbaarheid en organisaties, na een keuze op de card |
| `PATCH /api/organisation/videos/:id` | alleen het gewijzigde veld: `{ name }`, `{ description }` of `{ visibility, accessOrganisationIds }` |
| `DELETE /api/organisation/videos/:id` | verwijderen |
| `GET /api/organisation/organisations` | andere organisaties |

Antwoorden: `400` met `fields`, `403 not_owner`, `404 not_found`. Alleen de teksten in § 8 veranderen.

## 2. Pagina

- Breed (`page-wide`): cards links, sleepvlak rechts. Het begint naast de eerste cards, is 320 tot 560 px hoog en
  260 tot 440 px breed: het loopt door in de lege ruimte rechts van de pagina. Het blijft in beeld bij scrollen.
- Elke card heeft een wit vlak met rand en schaduw; de afbeelding vult de bovenkant.
- Smaller dan 1000 px: het sleepvlak staat boven de cards.
- In de code staat het sleepvlak vóór de cards, zodat het toetsenbord er meteen bij kan.
- De knop "Video toevoegen" boven aan de pagina en die in de lege bibliotheek vervallen. De lege bibliotheek zegt: "Er staan nog geen
  video's in de bibliotheek. Sleep je eerste video naar het sleepvlak, of kies een bestand."
- Sorteren: Naam (A–Z) (standaard), Naam (Z–A), Langste eerst, Kortste eerst, Grootste eerst, Kleinste eerst.

## 3. Sleepvlak (`drop-zone`, `data-state`)

| Toestand | Uiterlijk en tekst |
|---|---|
| `idle` | stippelrand, uploadicoon, "Sleep video's hierheen", knop "Bestanden kiezen" (`choose-files`), "Je kunt meerdere video's tegelijk toevoegen." en "MP4, maximaal {n} GB per video" |
| `dragging` | dikkere rand in de merkkleur, zachte achtergrond |
| `over` | doorgetrokken rand, tekst "Laat los om toe te voegen" |

Weigeringen (`upload-refusals`) staan onder de knop, met `role="alert"` en "Sluiten" (`clear-refusals`); is het venster open, dan daarin:

| Geval | Tekst |
|---|---|
| ander type | "{bestand}: Dit bestandstype kan niet worden gebruikt. Kies een MP4-video (de bestandsnaam eindigt op .mp4)." |
| map | "{map}: Dit is een map. Kies de video's in de map zelf." |

Kunnen de uploadinstellingen niet worden geladen, dan een korte melding onderaan het scherm: "Uploaden lukt nu niet. Probeer het later opnieuw."

## 4. Venster "Video toevoegen"

- Titel "Video toevoegen"; bij meer video's daaronder "2 van 3" (`step`).
- Eén video (`entry`): voorbeeldbeeld, "Naam", bestandsnaam en grootte, uitkomst van de controle, "Beschikbaarheid",
  bij Selectief de organisaties, "Beschrijving (optioneel)".
- Rechtsboven in de stap: rode prullenbak (`remove-entry`), tooltip "Uit de lijst halen", naam "{bestand} uit de lijst halen".
- Onderaan: alleen "Uploaden". Het kruisje rechtsboven sluit het venster; gestarte uploads gaan door (gewijzigd door spec 026).
- "Uploaden" uit: de reden staat in de stap ("Bestand wordt gecontroleerd…", de fout, of "Kies minstens één organisatie.").
- Focus: bij elke stap in "Naam"; is de video ongeldig, dan op de prullenbak. De teller en bestandsnaam worden voorgelezen.
- Escape sluit eerst een open menu, daarna pas het venster.

## 5. Beschikbaarheid

**Menu** (`availability-control`, `availability-button`, `availability-menu`, `pick-private`, `pick-selective`, `pick-public`):
zoals nu in de editor. Volgorde Privé, Selectief, Publiek.

- In het venster: knop met icoon, naam en pijl.
- Op de card (gewijzigd door spec 027): knop met icoon, naam en pijl. Bij de beheerder alleen het icoon in de statuskleur, minstens 32 bij 32 px. Tooltip "Beschikbaarheid: Privé". Toegankelijke naam
  "Beschikbaarheid van {titel}: Privé, wijzigen".
- Selectief is uit als er geen andere organisaties zijn: "Er zijn nog geen andere organisaties."

**Na een keuze op de card**:

| Keuze | Gevolg |
|---|---|
| dezelfde (Privé of Publiek) | niets |
| ruimer, naar Publiek | meteen bewaren, melding "Beschikbaarheid opgeslagen" |
| Selectief | venster "Organisaties kiezen" met de huidige keuze aangevinkt |
| iemand die de video in een cursus gebruikt, verliest toegang | eerst de waarschuwing, met "Annuleren" en "Wijzigen" (gewijzigd door spec 026) |

**Teksten**:

- Bij de organisaties: "Jouw eigen organisatie houdt altijd toegang."
- Selectief zonder overgebleven organisaties: "Niemand anders ziet deze video nu."
- Waarschuwing (`restrict-question`), met waarschuwingsicoon en `--todo`-kleuren: "2 organisaties gebruiken deze video in een
  cursus en kunnen hem daarna niet meer zien." (gewijzigd door spec 026)
- Mislukt: "Opslaan is niet gelukt. Probeer het opnieuw." Het icoon blijft zoals het was.
- Organisaties niet geladen: "Aanpassen lukt nu niet. Probeer het later opnieuw." Er wordt niets bewaard.

## 6. Card (`video`)

Van boven naar beneden, met vaste hoogte per regel zodat elke card even hoog is:

1. Beeld, zonder klikactie.
2. Titel (`name`), hooguit 2 regels.
3. Eigenaar, 360° of plat, en rechts de beschikbaarheid bij een eigen video.
4. Beschrijving (`description`), hooguit 2 regels. Eigen video zonder beschrijving: "Beschrijving toevoegen".
5. Duur en grootte.
6. "Verwijderen" (`delete`), rood, bij een eigen video; toegankelijke naam "Verwijderen: {titel}". Anders blijft de regel leeg.

**Tekst aanpassen** (`edit-name`, `edit-description`):

- Er is geen potlood; aanwijzen en focus markeren de tekst (gewijzigd door spec 026). Naam: "Naam van {titel} aanpassen", "Beschrijving van {titel} aanpassen".
- Aanpassen: veld met de hele tekst over de card heen. Enter bewaart de titel; in de beschrijving geeft Enter een nieuwe regel.
- Status (`save-state`, `role="status"`): "Opslaan…" of "Opgeslagen" (2 seconden). Een fout (`save-error`, `role="alert"`) heeft "Opnieuw
  proberen" (`save-retry`) en "Annuleren" (`save-cancel`). Uitleg bij een lege of te lange tekst: `text-problem`, `role="alert"`.
- Na bewaren of annuleren met het toetsenbord staat de focus weer op de tekst. Na Enter is die pas te zien bij de volgende toets
  of beweging van de muis (gewijzigd door spec 026).

| Fout | Tekst |
|---|---|
| lege titel | geen; de oude titel staat er weer (gewijzigd door spec 026) |
| te lang | "De naam mag maximaal 255 tekens lang zijn; de rest is niet overgenomen." (beschrijving net zo) |
| mislukt | "Niet opgeslagen. Probeer het opnieuw." |
| geen netwerk | "Niet opgeslagen: er is geen internetverbinding. Probeer het opnieuw als je weer verbinding hebt." (gewijzigd door spec 026) |
| video weg | "Deze video is niet meer beschikbaar." |

**Van een andere organisatie**: geen beschikbaarheid of "Verwijderen". Een afgekapte tekst is een knop (`show-full`) met de
tooltip "Hele tekst tonen", die de hele tekst over de card toont; Escape, nog een klik of verlaten sluit hem.

**Verwijderen**: bestaande bevestiging "Video verwijderen?" met de naam van de video.

## 7. Voortgang

- Venster (`panel`) met kop "Uploads" en knop "Sluiten" (`close-panel`), tooltip "Uploads verbergen".
- Regels (`upload-row`, `data-state`) zijn gelijk in het voortgangsvenster en de videolijst van de editor: naam, balk, status en
  "Annuleren", "Verwijderen uit wachtrij" of "Sluiten". Een hervatte upload heeft het label "Hervat".
- Klaar: vinkje en "Toegevoegd aan de bibliotheek". Mislukt: waarschuwingsicoon, reden en wat je kunt doen.
- Rondje (`circle`): opent of sluit altijd het venster, nooit de bestandskiezer. Gelukte uploads blijven staan; zonder uploads staat
  er een korte tekst (`uploads-empty`) (gewijzigd door spec 026).
- In de editor met open sidebar staat het geheel links van de sidebar.

## 8. Namen van de beschikbaarheid

| Plek | Oud | Nieuw |
|---|---|---|
| `AvailabilityPicker` | Algemeen beschikbaar, Selectief beschikbaar, Alleen eigen organisatie | Publiek, Selectief, Privé |
| "Mijn cursussen" | dezelfde oude namen | Publiek, Selectief, Privé |
| Beheer, lijst en venster | "Selectief beschikbaar (2 organisaties)", "Alleen eigen organisatie (NRZ)" | "Selectief (2 organisaties)", "Privé (NRZ)" |
| Logboek | "algemeen → alleen eigen organisatie" | "Publiek → Privé" |
| Waarschuwing bij delen van een cursus | "Video's die niet algemeen beschikbaar zijn" | "Video's die niet Publiek zijn" |
| Server, `shared_videos_warning` | "…video's die niet algemeen beschikbaar zijn." | "Deze cursus bevat video's die niet Publiek zijn." |
| Server, geen organisatie (2 plekken) | "…, of kies ‘Alleen eigen organisatie’." | "Kies minstens één organisatie, of kies ‘Privé’." |

De uitleg onder een keuze, zoals "Alleen jouw organisatie ziet deze video.", blijft.

## 9. Componenten

| Component | Krijgt | Geeft |
|---|---|---|
| `VideoUploader` | – | – (meldt zich aan bij de store) |
| `UploadDialog` | `files`, `settings` | `upload` (één video), `close` |
| `AvailabilityMenu` | `visibility`, `iconOnly`, `label`, `disabled`, `lockedReason` (waarom kiezen niet kan), `selectiveDisabled` | `pick` |
| `AvailabilityDialog` | `subject`, `availability`, `organisations`, `to`, `save`, `receivers`, `live` | `saved`, `cancel`, `ask`, `gone` |
| `InlineTextField` | `field` (`name` of `description`), `value`, `max`, `label`, `save`, `required`, `multiline`, `readonly`, `placeholder` | `editing` |
| `VideoCard` | `video`, `organisations`, `descriptionMaxLength`, `save` | `changed`, `editing`, `delete`, `gone`, `filter-owner` |

`InlineTextField`, `AvailabilityMenu` en `AvailabilityDialog` kennen geen video's, zodat de cursuscard ze later kan gebruiken.
