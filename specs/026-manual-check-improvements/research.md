# Research: Verbeteringen na de handmatige controle, deel 1

**Feature**: [spec.md](spec.md) | **Date**: 2026-12-23

Alle keuzes gaan uit van de bestaande code. Er zijn geen open vragen en geen nieuwe dependencies.

## Bevindingen van de gebruiker, nagekeken

| Bevinding | Uitkomst |
|---|---|
| `InlineTextField.vue` wordt gedeeld door video- en cursuskaarten | Klopt (`VideoCard.vue` en `CourseCard.vue`). Op cursuskaarten staat `quiet` aan. |
| Na Enter gaat de focus terug naar de titelknop | Klopt: `commit({ focus: true })`. |
| `VideosView.vue` regelt de focus als een kaart verplaatst | Klopt: na het sorteren krijgt het element dat de focus had hem terug. |
| De browser weet niet of anderen de video gebruiken | Klopt. `countLosingAccess` telt alleen wie de toegang verliest. |
| `videoUsage.js` berekent al gebruik | Klopt, maar telt ook overgenomen versies mee. Voor FR-003 is een eigen telling nodig (R2). |
| Het verschil tussen de inlogblokken komt door "Wachtwoord vergeten?" | Klopt voor een deel: ook elke melding maakt het blok hoger, en het blok staat verticaal in het midden, dus alles schuift. |

Ook gevonden:

- Uitloggen maakt de uploadlijst nu alleen leeg als er nog een upload loopt (`OrganisationLayout.vue`). Na een verlopen sessie
  blijft hij ook staan. Met een geschiedenis zou een volgende organisatie die zien (R7).
- Het scherm "Huisstijl" verspringt ook doordat het logo niet altijd even breed is (R9).
- De melding bij een lege tekst geldt ook voor de beschrijving van een cursus. Die blijft (R5).

## R1. Waarschuwing bij het beperken van een video

**Decision**: de server beslist. `PATCH` van een video (eigenaar en beheerder) antwoordt met `409 video_in_use_warning` en
`organisationCount` als een organisatie de toegang verliest én de video gebruikt. Er is dan niets bewaard. De browser toont de
waarschuwing en stuurt hetzelfde verzoek opnieuw met `acknowledgedOrganisationCount`. Is het aantal intussen hoger dan bevestigd,
dan komt opnieuw de 409.

**Rationale**: dit patroon bestaat al voor cursussen (`shared_videos_warning`), en `AvailabilityDialog.vue` kan er al mee omgaan. Het
gebruik wordt bepaald in dezelfde transactie als het bewaren, dus de waarschuwing is altijd actueel (FR-006). Lukt het bepalen niet,
dan mislukt het verzoek en verandert er niets. De regel staat op één plek, in `applyVideoChanges`, die eigenaar en beheerder al delen
(FR-007). De browser krijgt alleen een getal (FR-005).

**Alternatives considered**: een aparte route die het aantal vooraf geeft (extra verzoek, en het aantal kan verouderd zijn); de
gebruikende organisaties meesturen met de video (lekt namen, tegen FR-005); alles in de browser laten (kan niet).

## R2. Wat telt als gebruik

**Decision**: een nieuwe functie `organisationsUsingVideo(videoId, trx)` in `videoUsage.js`. Die geeft de eigenaren van niet
verwijderde cursussen met de video in het concept of in de live versie, zonder verwijderde organisaties. Ze gebruikt
`videoStepVersions` en `liveVersions`, maar niet `referencedVersionIds`.

**Rationale**: een overgenomen cursus telt niet (FR-003), en een eigen kopie telt vanzelf wel, want de kopie is een cursus met een
eigen eigenaar. "Live" houdt zo één definitie.

**Verliest de toegang**: in `applyVideoChanges`, voor elke gebruikende organisatie behalve de eigenaar: ze ziet de video nu (Publiek, of
Selectief en gekozen) en straks niet. Is de eigenaar van de video verwijderd, dan ziet niemand hem en verliest dus niemand de toegang. Alleen berekenen als de beschikbaarheid of de lijst is meegestuurd, zodat een titel wijzigen
geen extra query's kost.

**Gevolg**: `usageByVideo` en `coursesForVideo` veranderen niet, dus het overzicht van de beheerder ook niet.

## R3. Waarschuwing in de browser

**Decision**: `AvailabilityDialog.vue` telt bij een video niets meer zelf. Het stuurt de keuze, en toont bij de 409 de bestaande
vraag met de tekst uit het contract. De beheerder gebruikt hetzelfde venster (R14). Voor cursussen telt de browser met
`countLosingReceivers` alleen organisaties die de cursus hebben overgenomen; die staan al in het antwoord van de server. De editor haalt
ze bij het kiezen opnieuw op (feedback F01).

**Rationale**: zo blijven de knoppen, de focus en "Annuleren" zoals ze zijn. Bij Selectief gaat "Annuleren" terug naar de lijst.

## R4. Na Enter niets gemarkeerd, wel verder met Tab

**Decision**: de focus blijft op de titelknop, maar de markering wordt onderdrukt voor de hele pagina. Een klein hulpbestand,
`lib/unmarked.js`, zet een attribuut op `<html>`. Zolang dat er staat, tonen teksten op kaarten geen vlak bij aanwijzen en geen
focuslijn. Het attribuut verdwijnt bij de eerste toets of zodra de muis echt beweegt (`pointermove` naar een andere plek). Een herhaling
van een ingedrukt gehouden toets (`event.repeat`) telt niet als nieuwe toets.

**Rationale**:

- De focus blijft echt op de kaart, dus Tab en Shift+Tab werken vanzelf, ook nadat `VideosView.vue` de focus na het sorteren heeft
  teruggezet (FR-011).
- De muis staat na een klik vaak nog boven een titel. Verplaatst de kaart, dan komt een andere titel onder de muis. Daarom geldt het
  voor alle kaarten en niet alleen voor deze (FR-010).
- Een schermlezer weet nog waar hij is.

Een ingedrukt gehouden Enter mag de titel niet meteen weer openen: een herhaalde Enter op de titelknop doet niets.

**Alternatives considered**: de focus helemaal weghalen (`blur`). Tab begint dan na het verplaatsen van de kaart op een onvoorspelbare
plek, per browser anders. Alleen deze titel onderdrukken: lost de volgende titel onder de muis niet op.

## R5. Lege titel en potloodjes

**Decision**: bij `field="name"` komt de oude tekst terug zonder melding. Bij een verplichte beschrijving (cursus) blijft de uitleg. Het
potlood en de ruimte ervoor verdwijnen uit `InlineTextField.vue`, voor beide soorten kaarten. `CourseMenu.vue` in de editor houdt zijn
potlood en uitleg (spec 027).

**Rationale**: het onderdeel weet al welk veld het is; er is geen extra instelling nodig. Het vlak bij aanwijzen bestaat al.

## R6. Geen netwerk vaststellen

**Decision**: een hulpfunctie `isOffline(error)`: waar als het verzoek geen antwoord van de server kreeg (geen `status`) én de browser op
dat moment zegt offline te zijn (`navigator.onLine === false`).

**Rationale**: `navigator.onLine` is betrouwbaar als het `false` zegt; `true` betekent alleen dat er een netwerk is, niet dat het werkt.
Een verzoek dat mislukt terwijl de browser online zegt te zijn, kan ook aan de server liggen. Dan blijft de algemene melding (FR-014).

**Alternatives considered**: elk verzoek zonder antwoord "geen netwerk" noemen (klopt niet als de server uit staat); zelf een
testverzoek doen (extra verkeer en nog steeds een gok).

## R7. Uploadgeschiedenis

**Decision**: gelukte uploads blijven in `uploads.items`; `clearDone` verdwijnt. `UploadIndicator.vue` verandert zo:

| Onderdeel | Regel |
|---|---|
| Klik op de knop | opent of sluit altijd het venster, ook met een lege lijst |
| Vanzelf sluiten | 5 seconden nadat de laatste upload lukt; de klok stopt zodra de gebruiker zelf op de knop klikt |
| Knop zichtbaar | altijd op `/videos`; elders bij een upload die niet gelukt is, of zolang het venster open is |

`uploads.abortAll()` wordt bij elk uitloggen aangeroepen. Daarnaast onthoudt de store van welke organisatie de lijst is
(`claim(organisationId)`, vanuit `OrganisationLayout.vue`): bij een andere organisatie wordt hij leeggemaakt. Zo ziet dezelfde
organisatie na een verlopen sessie nog wel wat ze opnieuw moet kiezen (spec 002).

**Rationale**: één lijst is eenvoudiger dan een aparte geschiedenis. De voortgangsring, de wachtrij en de waarschuwing bij het sluiten
van het tabblad kijken al alleen naar actieve uploads (FR-025).

**Videoblok**: `uploadsToShow` verbergt al uploads die klaar waren vóór het laden van de lijst, maar tijdens het laden is die nog niet
bekend. `VideoPicker.vue` begint daarom met de uploads die bij het openen al klaar zijn als afgehandeld.

**Alternatives considered**: een aparte lijst met gelukte uploads (dubbele administratie); bewaren in de browser (tegen de aanname dat hij
na verversen leeg is).

## R8. Inlogblok zonder verspringen

> **Aangepast na feedback (F04)**: geen vrijgehouden ruimte in het blok. De regel "Wachtwoord vergeten?" en de melding staan onder het
> blok, buiten de hoogte die het midden van de pagina bepaalt.

**Decision**: één gedeeld onderdeel `AuthCard.vue` voor beide schermen, met plek voor de velden, de regel onder "Inloggen" en de knop naar
het andere scherm. Twee stukken hebben een vaste hoogte van twee regels:

- **de melding**, tussen de velden en "Inloggen". Hier staat de foutmelding, of anders de melding over de verlopen sessie;
- **de regel onder "Inloggen"**: "Wachtwoord vergeten? …" bij de organisatie, leeg bij de beheerder.

**Rationale**: het blok staat in het midden van het scherm, dus een gelijke hoogte geeft ook dezelfde plek. Twee regels is genoeg voor de
langste melding ("Te veel pogingen. Probeer het over een minuut opnieuw.") op 375 px. Met één onderdeel kunnen de schermen later niet weer
uit elkaar lopen. Een e2e-test meet het, want jsdom kent geen hoogtes.

**Nadeel**: boven "Inloggen" is er altijd wat lege ruimte. De gebruiker beoordeelt dat bij het laten zien.

**Alternatives considered**: de fout over het blok heen tonen (bedekt iets); het blok bovenaan uitlijnen (de knoppen verspringen dan nog
steeds); de fout als korte melding onderaan (verdwijnt vanzelf en valt minder op).

**Uitloggen**: `auth.logout()` geeft geen reden meer mee in het adres. Een oud adres met `?reason=logout` toont niets.

## R9. Huisstijl zonder verspringen

**Decision**:

- "Standaardkleuren gebruiken" staat naast "Kleuren opslaan" en stuurt beide kleuren als `null` in één verzoek. De API kan dat al.
- Een fout komt op de plek van de uitlegregel van dat blok ("Zonder eigen kleuren …" en "PNG, JPG of SVG …"), met een vaste hoogte: één
  regel, en twee op smalle schermen.
- Het logo krijgt een vak met een vaste breedte van 160 px, de grootste breedte van een logo. Zo blijven "Uploaden" en "Terug naar
  NRZ-logo" staan.
- Beide herstelknoppen staan er altijd en zijn uitgeschakeld als er niets te herstellen is.

**Rationale**: niets verschijnt of verdwijnt, dus er kan niets schuiven. `resetStyle` in de browser vervalt. De route
`DELETE /api/organisation/style` blijft bestaan met haar tests; opruimen valt buiten deze spec.

**Grens**: in de bovenbalk kan de naam van de organisatie iets opschuiven als het nieuwe logo breder of smaller is. Dat hoort bij een ander
logo; FR-036 geldt daarom voor de pagina zelf.

## R10. Beschikbaarheid aan de beheerkant

**Decision**: overal het bestaande `AvailabilityBadge.vue`, met icoon én naam:

- **Videolijst en venster**: de badge, met daarachter de extra gegevens als tekst. `availabilityText` wordt daarvoor `availabilityDetail`.
- **Wijzigen**: de keuzes in `AvailabilityPicker.vue` krijgen de badge als naam. Alleen het beheervenster toont die keuzes; de andere
  plekken gebruiken `organisations-only`.
- **Logboek**: `describe` geeft stukjes terug in plaats van één tekst, zodat de badge ertussen kan staan. Oude regels bewaren dezelfde
  waarden (`private`, `selective`, `public`), dus die krijgen de badge vanzelf.

**Rationale**: icoon, kleur en naam komen al uit `lib/availability.js`, met genoeg contrast.

## R11. Waarschuwing bij een bestaande organisatie

**Decision**: het bovenste `HandoverWarning` in `OrganisationFormView.vue` alleen tonen bij een nieuwe organisatie.

## R12. "Annuleren" bij een fout bestand

> **Vervallen na feedback (F02)**: de knop is weg. De prullenbak roept `next()` aan, het kruisje sluit. De tweede klik van een
> dubbelklik op de prullenbak telt niet.

**Decision**: in `UploadDialog.vue` roept de knop bij een afgekeurd bestand de bestaande `next()` aan, dezelfde als de prullenbak, en heet dan
altijd "Annuleren". Anders sluit hij het venster, met de tekst van nu. Een tweede klik van een dubbelklik telt niet.

**Rationale**: zonder die laatste regel zou een dubbelklik eerst het foute bestand overslaan en daarna alles annuleren.

## R14. Beheerder wijzigt op dezelfde kaart (feedback F03)

**Decision**: `AdminVideosView.vue` gebruikt `VideoCard`, met een eigen `loadChoices` en `subject="adminVideo"`, en vakken voor de extra
regels en "Bekijken". De lijst met kaarten (volgorde tijdens het bewerken, focus, bewaren) staat in `lib/videoCards.js`, gedeeld met
`VideosView.vue`.

**Rationale**: "precies dezelfde manier" blijft zo ook bij latere wijzigingen waar. De server kon losse velden al bewaren.

## R13. Werkwijze en tests

**Decision**: volg CLAUDE.md. Tijdens het bouwen alleen de tests van het onderdeel. Daarna schermafbeeldingen en feedback, en pas na akkoord de
hele testsuite. De bestaande tests die het oude gedrag controleren, worden bij hun onderdeel aangepast.

Geraakte e2e-tests: `001` (inloggen), `002/video-upload`, `003/video-edit` en `video-visibility`, `004/course-unavailable-video`,
`014/admin-video-edit-delete`, `022/upload-in-editor`, `023/upload-progress` en `video-card`, `024/edit-on-card`, `025/organisation-form` en
`login-screen`. Een push naar GitHub start de hele testsuite in CI, dus pushen kan het best na het akkoord.
