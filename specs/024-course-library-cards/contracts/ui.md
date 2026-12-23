# UI-contract: Cursusbibliotheek: duidelijk overnemen en beschikbaarheid op de card

**Feature**: [../spec.md](../spec.md) | **Research**: [../research.md](../research.md) | **Data**: [../data-model.md](../data-model.md)

Namen tussen haakjes zijn `data-test`-namen. Bestaande namen blijven waar het onderdeel blijft.

## 1. API (ongewijzigd)

| Verzoek | Gebruik |
|---|---|
| `POST /api/organisation/course-references` | overnemen; `404` niet meer beschikbaar, `409 course_already_added` |
| `POST /api/organisation/course-references/:id/copy` | "Kopie maken" |
| `GET /api/organisation/courses/:id` | actuele beschikbaarheid na een keuze op de card |
| `PUT /api/organisation/courses/:id/availability` | bewaren; `409 shared_videos_warning` vraagt eerst om bevestiging |
| `GET /api/organisation/organisations` | andere organisaties |

## 2. Cursusvenster van een gedeelde cursus (`library-details`)

Voet: links de knop om over te nemen, rechts "Bekijken" (alleen na overnemen, `view-taken-over`) en "Sluiten" (`details-close`).

**Knop** (`add-course`, `data-state`):

| Toestand | Tekst | Uiterlijk |
|---|---|---|
| `idle` | "Toevoegen aan mijn organisatie" | gewone knop |
| `busy` | "Bezig met toevoegen…" | gedempt, `aria-disabled`, `aria-busy` |
| `done` | vinkje en "Overgenomen" | groen (`--ok`) met witte tekst, `aria-disabled` |

- De knop houdt dezelfde plek, breedte en focus in alle toestanden.
- Animatie: hooguit 600 ms, klasse `celebrate`, alleen na net gelukt overnemen en niet bij "minder beweging".
- Voor schermlezers staat er een `role="status"` met "“{cursus}” is overgenomen." na gelukt overnemen.
- Het label "Al overgenomen" in het venster en de melding "Cursus toegevoegd aan jouw cursussen" vervallen.
- De hint over een eigen kopie (`has-copy-hint`) staat in de inhoud van het venster.

**Uitleg bij mislukken** (`add-error`, `role="alert"`), over de hele breedte boven de knoppen:

| Geval | Tekst |
|---|---|
| geen verbinding | "Overnemen is niet gelukt. Controleer je internetverbinding en probeer het opnieuw." |
| andere fout | "Overnemen is niet gelukt. Probeer het later opnieuw." |
| niet meer beschikbaar | venster dicht en korte melding "Deze cursus is niet meer beschikbaar." (bestaand) |

Is het venster al dicht, dan komt dezelfde tekst als korte melding onderaan het scherm, met de naam: "“{cursus}”: Overnemen is
niet gelukt. …". Bij `401` neemt het bestaande inloggen het over.

## 3. Melding bij "Aanpassen" (`copy-reference`)

- Titel: "Cursus aanpassen"
- Tekst: "Deze cursus is van {organisatie}. Wil je hem aanpassen, dan maak je een eigen kopie."
- Knoppen: "Annuleren" (`confirm-cancel`, beginfocus) en "Kopie maken" (`confirm-ok`)
- Gelukt: de editor opent met de bestaande melding "Je eigen kopie is klaar. Je kunt hem nu aanpassen."
- Geen verbinding: "Kopie maken is niet gelukt. Controleer je internetverbinding en probeer het opnieuw." Andere fouten zoals nu.

## 4. Card

De statuskolom, van boven naar beneden:

| Deel | Mijn cursussen | Overgenomen | Ontdekken |
|---|---|---|---|
| Beschikbaarheid (`course-availability`) | knop | – | – |
| Labels (`course-labels`) | status, "Overgenomen door …" | nieuwe versie of ingetrokken | "Al overgenomen" |
| Informatieblok (`course-counts`) | "2 video’s · 1 vraag" | idem | idem |

- Weg: "Op de Quest: versie …", publicatiedatum (`publication-detail`) en "bewerkt …".
- Al het andere op de card blijft. Een klik op de card doet hetzelfde als nu.
- Breed 164 px hoog. Tot 900 px breed staan de delen onder elkaar, zonder vaste hoogte.
- Een afgekapt label is met een tooltip helemaal te lezen.

**Beschikbaarheid**: `AvailabilityMenu` met icoon, tekst en pijl, zoals in de editor.

- Toegankelijke naam: "Beschikbaarheid van {cursus}: Privé, wijzigen". Bij een eigen kopie zonder "wijzigen".
- Eigen kopie: Privé, zonder pijl of menu. Tooltip: "Een aangepaste cursus is alleen voor jouw organisatie en kan niet gedeeld worden."
- Selectief is uit als er geen andere organisaties zijn: "Er zijn nog geen andere organisaties."
- Selectief opent "Organisaties kiezen" met "Jouw organisatie houdt altijd toegang."
- Een klik op de knop, in het menu of in een venster erbij opent nooit de editor.

| Uitkomst | Melding |
|---|---|
| bewaard | "Beschikbaarheid opgeslagen" |
| ophalen mislukt | "Aanpassen lukt nu niet. Probeer het later opnieuw." |
| bewaren mislukt | "Opslaan is niet gelukt. Probeer het opnieuw." |
| cursus verwijderd | "Deze cursus is niet meer beschikbaar."; de card verdwijnt en de focus gaat naar een card ernaast |
