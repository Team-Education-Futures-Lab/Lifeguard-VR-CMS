# UI-contract: Verbeteringen na de handmatige controle, deel 1

**Feature**: [../spec.md](../spec.md) | **Research**: [../research.md](../research.md) | **API**: [api.md](api.md)

Namen tussen haakjes zijn `data-test`-namen. Bestaande namen blijven, tenzij hier staat dat het onderdeel vervalt.

## 1. Beschikbaarheid van een video beperken (US1)

Op de kaart (`availability-dialog`), bij de eigenaar en bij de beheerder:

| Situatie | Wat de gebruiker ziet |
|---|---|
| Geen `409` | Geen vraag. Melding "Beschikbaarheid opgeslagen", zoals nu. |
| `409 video_in_use_warning` | De tekst uit `message` (`restrict-question`), met "Annuleren" en "Wijzigen". |
| "Wijzigen" | Hetzelfde verzoek opnieuw, met `acknowledgedOrganisationCount`. |
| "Annuleren" bij Privé | Alles dicht, niets veranderd. |
| "Annuleren" bij Selectief | Terug naar de lijst, met de keuzes er nog in. |
| Andere fout | Zoals nu; de oude beschikbaarheid blijft staan. |

"… kan deze video daarna niet meer zien." zonder gebruik in een cursus komt nergens meer voor.

**Cursussen** (kaart en editor, FR-054): alleen een vraag als een organisatie die de cursus heeft overgenomen de toegang verliest.

- Eén: "1 organisatie heeft deze cursus overgenomen. Die houdt de huidige versie, maar krijgt geen nieuwe versies meer."
- Meer: "2 organisaties hebben deze cursus overgenomen. Die houden hun huidige versie, maar krijgen geen nieuwe versies meer."

Met "Annuleren" en "Wijzigen" (`restrict-question`). De regel `restrict-receivers` en "… kunnen deze cursus daarna niet meer zien in de
cursusbibliotheek." vervallen. De editor vraagt de overnames opnieuw op bij het kiezen.

## 2. Teksten op de kaart (US2)

Geldt voor `InlineTextField` op video- en cursuskaarten.

- **Geen potlood**, ook niet bij aanwijzen of focus. Bij aanwijzen een licht vlak; bij focus met het toetsenbord de gewone focuslijn. De
  naam voor schermlezers en de tooltip ("Naam van … aanpassen") blijven.
- **Na Enter** heeft de titelknop de focus, zonder zichtbare markering. Zolang `<html>` het attribuut `data-unmarked` heeft, is geen
  enkele tekst op een kaart gemarkeerd. Het verdwijnt bij de volgende toets of beweging van de muis; een
  herhaling van dezelfde ingedrukte toets telt niet.
- **Herhaalde Enter** (ingedrukt gehouden) opent de titel niet opnieuw.
- **Lege titel**: de oude titel terug, geen melding (`text-problem` verschijnt niet).

| Bewaren mislukt | Op de kaart (`save-error`) | Korte melding na weggaan van de pagina |
|---|---|---|
| Geen netwerk | "Niet opgeslagen: er is geen internetverbinding. Probeer het opnieuw als je weer verbinding hebt." | "Naam van …: niet opgeslagen, want er is geen internetverbinding." |
| Anders | "Niet opgeslagen. Probeer het opnieuw." | "Naam van …: niet opgeslagen. Probeer het opnieuw." |

## 3. Venster "Video toevoegen" (US3)

Onderaan staat alleen "Uploaden". De knop "Annuleren"/"Sluiten" (`upload-cancel`) vervalt.

| Bediening | Doet |
|---|---|
| Prullenbak (`remove-entry`), bij elk bestand | Haalt dit bestand weg en toont het volgende, of sluit het venster |
| Kruisje rechtsboven, Escape | Sluit het venster; wat nog komt wordt niet toegevoegd, wat al gestart is loopt door |

Na het weghalen staat de focus in de nieuwe stap. De tweede klik van een dubbelklik telt niet.

## 4. Uploadknop en geschiedenis (US4)

- Knop (`circle`): "Uploads tonen" of "Uploads verbergen". Loopt er iets, dan "Uploads tonen (Uploaden: 1 bezig, 2 wachtend)". Altijd met
  `aria-expanded`. "Video toevoegen" als naam vervalt.
- Venster (`panel`) zonder uploads (`uploads-empty`): "Nog geen uploads. Wat je in dit tabblad uploadt, zie je hier terug."
- Een gelukte upload houdt "Toegevoegd aan de bibliotheek" en de knop "Sluiten" om de regel weg te halen.

## 5. Inlogschermen (US5)

In het blok, op beide schermen gelijk: logo, titel, eerste veld, wachtwoord met oogje, "Inloggen", en de knop naar het andere scherm
(`admin-login-link`, `organisation-login-link`). Er is geen lege ruimte vrijgehouden. De titel staat altijd
op één regel, ook met een breder lettertype.

Onder het blok:

1. Regel (`auth-hint`), alleen bij de organisatie: "Wachtwoord vergeten? Neem contact op met de beheerder."
2. Melding (`auth-message`). Een fout (`role="alert"`) gaat voor de melding over de verlopen sessie (`role="status"`).

Wat onder het blok staat, telt niet mee voor de plek van het blok, dus er verspringt niets.

De twee schermen gebruiken `AuthCard.vue`. Er is geen melding na uitloggen.

## 6. Huisstijl (US6)

**Blok "Kleuren"**: uitleg, twee kleuren, en één rij met "Kleuren opslaan" en "Standaardkleuren gebruiken" (`reset-colours`).

**Blok "Logo"**: uitleg, en één rij met het logo in een vak van 160 px, "Uploaden", en helemaal rechts "Terug naar NRZ-logo"
(`reset-logo`). Past dat niet op een smal scherm, dan loopt de rij door op een volgende regel en blijft de knop rechts.

| Knop | Uitgeschakeld als | Melding |
|---|---|---|
| "Standaardkleuren gebruiken" | beide kleuren standaard zijn en er geen andere kleur is ingevuld | "Standaardkleuren hersteld" |
| "Terug naar NRZ-logo" | het NRZ-logo in gebruik is | "NRZ-logo hersteld" |

Een fout staat op de plek van de uitleg van dat blok, in de foutkleur en met `role="alert"`. "Standaardkleur gebruiken", "Logo verwijderen"
en "Terug naar standaard" vervallen, met hun vraag.

## 7. Beheer (US7)

**Videolijst**: dezelfde kaart als in de videobibliotheek (`VideoCard`, spec 023 §6). Naam, beschrijving en beschikbaarheid zijn op de
kaart te wijzigen, met dezelfde bediening, vragen en meldingen; "Verwijderen" staat op de kaart. "Wijzigen" vervalt.

| Extra op de kaart | Inhoud |
|---|---|
| Regel (`uploaded` of `deleted`) | "Geüpload op …" of "Verwijderd op …" |
| Gebruik (`usage`) | Zoals nu, met `owner-deleted` "Organisatie verwijderd" erachter |
| "Bekijken" (`view-video`) | Opent het venster met de cursussen |

- Bij Selectief: alle actieve organisaties behalve de eigenaar, met "Alleen de eigenaar en de organisaties die je kiest."
- Een klik op de eigenaar filtert op die organisatie. Een verwijderde video heeft alleen "Bekijken".
- Wijzigingen staan zoals altijd in het logboek.

**Venster en logboek**: `AvailabilityBadge` met icoon en naam (de class `availability-badge`):

| Plek | Na de badge |
|---|---|
| Venster (`availability-text`) | Privé: "(naam van de eigenaar)"; Selectief: de namen, of "geen organisaties meer gekozen. Alleen de eigenaar ziet deze video." |
| Logboek | `beschikbaarheid: [oud] → [nieuw]`, met de overige wijzigingen als tekst |

Het venster heeft alleen nog "Verwijderen" en "Sluiten".

**Organisatie**: `handover-warning` staat één keer op elk scherm: boven "Aanmaken" bij een nieuwe, en boven "Wachtwoord instellen" bij een
bestaande organisatie.
