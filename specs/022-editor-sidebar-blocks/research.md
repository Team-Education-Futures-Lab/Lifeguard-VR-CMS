# Research: Sidebar en blokken van de cursuseditor

**Feature**: [spec.md](spec.md) | **Datum**: 2026-12-23

De vragen zijn beantwoord door de bestaande code te lezen, ook die van Vue Flow 1.45.0. Er is nog niets in een browser
gemeten; wat dat wel vraagt, staat bij Risico's in [plan.md](plan.md).

## R1. Huidige werking

| Onderdeel | Nu | Bestand |
|---|---|---|
| Titel van de sidebar | "Video-onderdeel" of "Vraag", zonder icoon | `editor/Inspector.vue` |
| Instellingen van een blok | melding, video of vraag, antwoorden, feedback, onderaan start en verwijderen | `editor/NodeEditForm.vue` |
| "Gaat naar" en "Daarna" | gewone `<select>`, met "Vraag: " vóór een vraag | `editor/NodeEditForm.vue` |
| Video kiezen | eigen lijst met zoekveld; laadt de bibliotheek één keer | `editor/VideoPicker.vue` |
| Uploaden | store voor het hele CMS, loopt door bij wisselen van pagina | `stores/uploads.js` |
| Uploadvenster | losse component met bestanden en instellingen als invoer | `components/UploadDialog.vue` |
| Bestand kiezen en venster openen | staat in de pagina zelf | `views/VideosView.vue` |
| Keuzemenu op het canvas | nieuw, bestaand (met zoekveld) en weghalen | `editor/ConnectMenu.vue` |
| Blokken op het canvas | vraagblok met icoon en `--brand-2`; videoblok zonder icoon, plusje in `--brand` | `editor/QuestionNode.vue`, `editor/VideoNode.vue` |

## R2. Kleur, icoon en naam per bloktype op één plek

**Decision**: een nieuw bestand `lib/blockTypes.js` met per type de naam, de naam voor een nieuw blok, het icoon en de
kleurvariabelen, en een kleine component `BlockTypeIcon.vue` die het gekleurde rondje met icoon tekent.

| Type | Naam | Icoon | Kleur | Kleur van het icoon |
|---|---|---|---|---|
| `video` | Videoblok | `film` | `--brand` | `--brand-ink` |
| `question` | Vraagblok | `question` | `--brand-2` | `--brand-2-ink` |

Het videoblok krijgt het label "Videoblok" over de miniatuur heen, zodat het blok niet hoger wordt.

**Rationale**: dit zijn de kleuren die nu op het canvas staan. De `-ink`-variabelen zorgen al voor leesbare iconen bij elke
huisstijl. Het canvas ordenen rekent met een vaste hoogte van een blok (`NODE_H`); een extra regel zou dat verstoren.

**Alternatives considered**: vaste kleuren los van de huisstijl (wijkt af van de wens om de canvaskleuren te gebruiken); de
stijl in elke component herhalen (dan lopen kleuren uit elkaar).

## R3. "Gaat naar"-menu

**Decision**: een nieuwe component `BlockSelect.vue`: een knop met daaronder een lijst volgens het listbox-patroon van WAI-ARIA.
De component vervangt beide `<select>`s en schrijft via het bestaande `setTarget`. De lijst opent in de sidebar zelf en
scrolt in beeld. Pijltjes, Home, End, Enter, spatie, Escape en Tab werken, en een letter typen springt naar een naam.

**Rationale**: een gewone `<select>` kan niet in elke browser iconen tonen. De letterfunctie zit nu in de `<select>` en
is geen zoekveld; zonder die functie zou de toetsenbordbediening achteruitgaan. Escape stopt bij de component, anders sluit
`CanvasEditor.onKey` ook de sidebar.

**Alternatives considered**: UI-library (uitgesloten); aanpasbare `<select>` in CSS (niet in alle browsers); een lijst op
`body` met berekende plek (meer code, nodig is het niet omdat de sidebar scrolt).

## R4. Goede en foute antwoorden

**Decision**: de bestaande radio blijft. Elke antwoordregel krijgt een achtergrond en rand in groen of rood, met daarnaast een
vinkje of kruisje als teken zonder klikfunctie. Nieuwe variabele `--ok-soft`; `--ok`, `--err` en `--err-soft` bestaan al. Het
invoerveld blijft wit. Een invoerfout houdt zijn eigen rand op het veld en zijn melding eronder.

Op het canvas krijgt de regel van het goede antwoord een groene rand; alle regels krijgen een even dikke doorzichtige
rand, zodat er niets verschuift.

**Rationale**: `setCorrect` past het gedeelde model aan, dus sidebar en canvas volgen vanzelf. De radio geeft al
toetsenbordbediening en een naam voor schermlezers.

**Alternatives considered**: het icoon als knop of een tekstknop (afgewezen in Clarifications).

## R5. Feedback verbergen zonder te wissen

**Decision**: alleen het veld verdwijnt uit `NodeEditForm.vue`. `courseMapping.js` blijft `feedback` lezen en meesturen, en de
server verandert niet.

**Rationale**: "Opslaan" stuurt alle blokken in hun geheel. Zou `feedback` niet meer meegaan, dan maakt de server het
leeg. Een test legt vast dat bestaande feedback bij opslaan in het verzoek staat.

**Alternatives considered**: `feedback` uit het model halen (wist gegevens).

## R6. Uploaden vanuit het videoblok

**Decision**:

- De stappen "bestand kiezen, instellingen laden, venster openen, upload starten" gaan uit `VideosView.vue` naar een gedeelde
  functie `lib/uploadFlow.js`. De videobibliotheek en `VideoPicker.vue` gebruiken allebei die functie, `UploadDialog.vue` en de
  bestaande store.
- De statusteksten en het percentage gaan uit `UploadIndicator.vue` naar `lib/uploadStatus.js`, voor dezelfde teksten.
- Een nieuwe component `UploadRows.vue` toont in de videolijst, boven de video's, alle uploads die nog niet klaar zijn.
  Een regel is geen keuzeknop. Annuleren en sluiten gaan via de store.
- `VideoPicker.vue` laadt opnieuw als `addedCount` verandert, zonder de lijst of het zoekveld weg te halen. Een regel die klaar is,
  blijft staan tot de video in de lijst zit.

**Rationale**: dezelfde code geeft dezelfde controles, grenzen en meldingen (FR-022). De store hoort niet bij een pagina,
dus uploads lopen door bij een ander blok. Het melden van een geweigerde video en de uploadknop rechtsonder werken al op elke
pagina via `OrganisationLayout.vue`.

Het uploadvenster en de bestandskiezer staan in `Inspector.vue`, niet in `VideoPicker.vue`. Een nieuw blok krijgt bij het eerste
opslaan een andere sleutel, waardoor het formulier opnieuw wordt opgebouwd en een open venster zou verdwijnen.

De bestaande `ResumeNotice` staat ook in het videoblok, boven de videolijst, als er een onderbroken upload is. Hervatten
werkt door hetzelfde bestand weer te kiezen; de store zoekt zelf naar de eerdere upload.

**Alternatives considered**: de stappen kopiëren naar de editor (gaat uiteenlopen); een eigen, eenvoudiger venster (niet
"precies zoals"); de nieuwe video meteen in het blok zetten (tegen FR-024).

## R7. Toetsen en focus bij een open venster

**Decision**: `CanvasEditor.onKey` en `CourseEditor.onKey` doen niets zolang er een venster met `aria-modal="true"` open is.
Delete en Backspace werken niet als de focus in de sidebar staat.

**Rationale**: beide luisteren naar het hele venster. Zonder deze controle sluit Escape in het uploadvenster ook de sidebar,
verwijdert Delete op een knop in dat venster het gekozen blok, en draait Ctrl+Z op een knop een blokwijziging terug. Backspace op
een knop in de sidebar verwijdert nu ook het blok; met meer knoppen in de sidebar wordt dat een groter risico.

`Modal.vue`, de basis van het uploadvenster, zet de focus nu niet in het venster. Het gebruikt voortaan `useDialogFocus`, zoals de
andere vensters van de editor. Dat geldt meteen voor alle vensters op deze basis in het CMS.

**Alternatives considered**: elk venster de toetsen laten tegenhouden (moet dan in alle vensters, en wordt vergeten).

## R8. Een blok kiezen met muis en toetsenbord

**Decision**:

- `node-drag-threshold` wordt 5 schermpixels. Vue Flow geeft bij een kleinere beweging toch een klik door. Vue Flow meet in
  de schaal van het canvas; de waarde is daarom `5 / zoom` (gebleken bij het bouwen: op zoom 0,5 was de marge maar 2,5 px).
- Enter en spatie op een blok met focus roepen `ed.select` aan.
- `disable-keyboard-a11y` gaat aan. Blokken blijven met Tab bereikbaar en krijgen een Nederlandse naam, zoals "Videoblok:
  Zwembad". Verbindingen zijn niet meer met Tab bereikbaar.

**Rationale**: nu is de grens 1 pixel; wie iets meer beweegt, versleept het blok en krijgt geen sidebar. Enter
selecteert nu alleen binnen Vue Flow, waardoor de sidebar niet opent. De ingebouwde toetsen geven Engelse uitleg en
verschuiven blokken zonder dat de nieuwe plek in de cursus komt; die verschuiving gaat nu ook al verloren. Een
verbinding wijzigen of weghalen kan met het toetsenbord in de sidebar.

**Alternatives considered**: de ingebouwde toetsen houden en de plek opslaan (extra functie, niet gevraagd, en de uitleg
blijft Engels).

## R9. Canvas: keuzemenu en plusje

**Decision**: `ConnectMenu.vue` houdt "Nieuw videoblok", "Nieuw vraagblok" en, bij een bestaande verbinding, "Verbinding
weghalen". De lijst, het zoekveld en `@choose` verdwijnen. In het videoblok hangt alleen de cirkel af van `node.next`; het
verbindingspunt zelf blijft staan.

**Rationale**: `node.next` is ook de bron van de lijn, dus verbinden, weghalen en ongedaan maken werken meteen door. Zonder het
verbindingspunt zou Vue Flow de lijn niet kunnen tekenen en kan de docent niet opnieuw trekken.

**Alternatives considered**: het hele verbindingspunt verbergen (breekt de lijn).

## R10. Namen

**Decision**: "Videoblok" en "Vraagblok" in de editor en in de vier meldingen van `courseDraft.js` die in de editor kunnen
verschijnen. In "nog te doen" wordt de groep "Videoblokken zonder video" en het voorvoegsel "Vraagblok: ". De vervangende namen
"Kies een video" en "Nieuwe vraag" blijven: die staan op de plek van de inhoud. De code houdt `video` en `question`.

**Rationale**: volgt FR-001 en de Assumptions. Interne namen wijzigen raakt de database en de Quest-app zonder nut.

**Alternatives considered**: ook "onderdeel" vervangen (de spec houdt "Startonderdeel" en "Geen volgend onderdeel").
