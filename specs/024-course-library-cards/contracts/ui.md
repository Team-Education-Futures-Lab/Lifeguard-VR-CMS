# UI-contract: Cursusbibliotheek: duidelijk overnemen en beschikbaarheid op de card

**Feature**: [../spec.md](../spec.md) | **Research**: [../research.md](../research.md) | **Data**: [../data-model.md](../data-model.md)

Namen tussen haakjes zijn `data-test`-namen. Bestaande namen blijven waar het onderdeel blijft.

## 1. API (ongewijzigd)

| Verzoek | Gebruik |
|---|---|
| `POST /api/organisation/course-references` | overnemen; `404` niet meer beschikbaar, `409 course_already_added` |
| `POST /api/organisation/course-references/:id/copy` | "Kopie maken" |
| `GET /api/organisation/courses/:id` | actuele beschikbaarheid, titel en beschrijving vóór een wijziging op de card |
| `PUT /api/organisation/courses/:id/details` | titel of beschrijving bewaren |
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

- Het venster krijgt van het tabblad `takeOver` en `busy` (research R1); bij `busy` opent het met de knop in die toestand.
- De knop houdt dezelfde plek, breedte en focus in alle toestanden.
- Animatie: hooguit 600 ms, klasse `celebrate`, alleen na net gelukt overnemen en niet bij "minder beweging".
- Voor schermlezers staat er een `role="status"` met "“{cursus}” is overgenomen." na gelukt overnemen.
- Een cursus die al is overgenomen opent dit venster niet, maar meteen het venster van de overgenomen cursus (`taken-over-details`).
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
- Meldingen op de card, zonder versienummer: "Nieuwe versie beschikbaar", "Nieuwere versie beschikbaar", of de bestaande reden van
  intrekken met "Jullie houden de huidige versie." In het cursusvenster blijven de versienummers staan.
- Al het andere op de card blijft. Een klik op de card doet hetzelfde als nu.
- Breed minstens 164 px hoog; een lange beschrijving staat er helemaal en maakt de card hoger. Tot 900 px breed staan de delen onder elkaar, zonder vaste hoogte.
- Een afgekapt label is met een tooltip helemaal te lezen.

**Titel en beschrijving** van een eigen cursus: `InlineTextField` met `quiet` (markering bij hover en focus, geen potlood; gewijzigd door spec 026).

- Openen: `edit-name` en `edit-description`; tekstvak: `name-input` en `description-input`; uitkomst: `save-state`, alleen voor schermlezers.
- Een gepubliceerde cursus zonder andere wijzigingen gaat na bewaren meteen live. Mislukt dat: "“{cursus}” is bewaard, maar nog niet
  gepubliceerd. Open de cursus om hem te publiceren."
- Lege titel: de oude titel komt terug zonder melding (gewijzigd door spec 026). Lege beschrijving: "Vul een beschrijving in. De oude beschrijving
  is teruggezet."
- Mislukt: "Niet opgeslagen. Probeer het opnieuw." met "Opnieuw proberen" en "Annuleren". Zonder netwerk zegt de melding dat er
  geen internetverbinding is (gewijzigd door spec 026).
- De afbeelding (`.cc-open`) is de link naar de editor: "{cursus} openen".
- Een eigen cursus heeft geen herkomstlabel; een eigen kopie wel.

**Verwijderen uit mijn organisatie**: "“{cursus}” verdwijnt uit jouw cursussen en is na de volgende synchronisatie niet meer te
downloaden op de VR-brillen.", en bij een ingetrokken cursus dat opnieuw toevoegen niet kan.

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
