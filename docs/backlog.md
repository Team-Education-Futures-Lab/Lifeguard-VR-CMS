# Backlog

Uitgestelde wensen voor het CMS. Een item hier is nog geen afspraak; het gaat via de Spec Kit-flow
zodra het wordt opgepakt.

## Handmatige controles van de UI-specs 021 tot en met 025

Deel 1 tot en met 6 van [handmatige-controle-ui-specs.md](handmatige-controle-ui-specs.md) zijn doorlopen (stand 2026-12-23). De nummers
hieronder (zoals 5.21) verwijzen daarnaar; `021-16` is controle 16 uit de quickstart van spec 021. Wat niet klopte, is opgelost in
spec 026 en spec 027; spec 026 moet nog bekeken worden. De controles met alleen het toetsenbord en op andere schermbreedtes zijn niet met de hand gedaan.

- [ ] **Spec 021, publiceerknop, titelmenu en terugknop** ([quickstart](../specs/021-publish-title-menu/quickstart.md))
  - Gedaan: alles uit deel 5 en 6; 5.21, 5.25 en 6.10 na aanpassing met spec 027.
  - Niet gedaan: alleen het toetsenbord (`021-17`) en een korte en een lange titel op 1024 en 1920 px (`021-16`).
- [ ] **Spec 022, sidebar en blokken van de editor** ([quickstart](../specs/022-editor-sidebar-blocks/quickstart.md))
  - Gedaan: alles uit deel 5.
  - Open: 9.5, oude feedback in de klassikale les (`022-4`).
  - Niet gedaan: alleen het toetsenbord (`022-17`), een rode en een groene huisstijl (`022-18`) en 1024 px met een lopende upload
    (`022-19`). Alleen automatisch getest: een upload die de server weigert (`022-12`).
- [ ] **Spec 023, videobibliotheek** ([quickstart](../specs/023-video-library-cards/quickstart.md))
  - Gedaan: alles uit deel 4 en 5, behalve wat hieronder staat.
  - Wacht op goedkeuring van spec 026: 4.8, 4.10, 4.11, 4.13, 4.15, 4.16 en 6.18, en de gewijzigde tekst van 4.17.
  - Open: 9.2, schermlezer (`023-24`), en 9.4, slepen in Firefox en Edge.
  - Niet gedaan: alleen het toetsenbord (`023-23`) en 1024 en 800 px (`023-25`). Alleen automatisch getest: `023-9` en `023-10`.
- [ ] **Spec 024, cursusbibliotheek** ([quickstart](../specs/024-course-library-cards/quickstart.md))
  - Gedaan: alles uit deel 6; 6.11 na aanpassing met spec 027.
  - Open: 9.3, schermlezer (`024-18`).
  - Niet gedaan: alleen het toetsenbord (`024-17`) en 1280, 901 en 375 px (`024-19`).
- [ ] **Spec 025, kleine verbeteringen en de bovenbalk** ([quickstart](../specs/025-usability-improvements/quickstart.md))
  - Gedaan: alles uit deel 1, 2, 3 en 5, ook het wachtwoordveld met alleen het toetsenbord (2.3).
  - Vervallen: 3.7. Niet van toepassing: 5.4. Nog te bevestigen: de gewijzigde tekst van 2.5 en 6.15 (spec 026).
  - Open: 9.1, de QR-code scannen met een echte Quest 3 (`025-7`).
- [ ] **Spec 026, verbeteringen na de handmatige controle, deel 1** ([quickstart](../specs/026-manual-check-improvements/quickstart.md))
  - Niet gedaan: de hele tabel uit stap 2, 17 controles. Vink daarna de controles af die hierboven op spec 026 wachten.
- [x] **Spec 027, verbeteringen na de handmatige controle, deel 2** ([quickstart](../specs/027-editor-library-improvements/quickstart.md))
  - Gedaan: de hele tabel uit stap 2 (2026-12-23). De volledige beschikbaarheidsknop in de videobibliotheek kwam daar als wens uit en is
    daarna gebouwd.
- [ ] **Deel 9, met extra spullen**: 9.1 (Quest 3), 9.2 en 9.3 (schermlezer), 9.4 (Firefox en Edge) en 9.5 (oude cursus met
  feedback).

## Verbeteringen na de handmatige controle, deel 1 — in opbouw (spec 026)

In opbouw met spec 026 (`specs/026-manual-check-improvements`): inlogschermen die stilstaan, vaste herstelknoppen bij "Huisstijl", een
uploadgeschiedenis, een fout bestand overslaan, teksten op de kaart zonder potlood, alleen nog een waarschuwing als een ander de
video of cursus echt gebruikt, en video's wijzigen op de kaart bij de beheerder. Eerste feedbackronde verwerkt. Wacht op de
quickstart door de gebruiker, zie "Handmatige controles" hierboven.

## Verbeteringen na de handmatige controle, deel 2 — gebouwd (spec 027)

Gebouwd met spec 027 (`specs/027-editor-library-improvements`): een takenlijst in de zijbalk die stilstaat, een blok verplaatsen zonder
te hoeven bijwerken, het eigen blok onderaan "Gaat naar", een titelmenu zonder potlood en beschikbaarheid, als herkomst alleen het icoon
en de organisatie, een snelle uitleg bij een kopie op Privé, een duidelijk label en een melding als je al een eigen kopie hebt, en in
de videobibliotheek de beschikbaarheid als volledige knop.

## Organisatiecode en wachtwoord meteen naar de organisatie mailen (misschien)

Idee van 2026-12-23. Nu geeft de beheerder de organisatiecode en het wachtwoord zelf door. Eerst uit te zoeken:

- Er is geen e-mailadres per organisatie, en het CMS kan geen mail versturen.
- Een link om zelf een wachtwoord in te stellen is veiliger dan een wachtwoord in een mail.

## Kleine verbeteringen na de gebruikerstest — gebouwd (spec 025)

Gebouwd met spec 025 (`specs/025-usability-improvements`): "Quest koppelen" met de QR-code eerst en alles in één oogopslag, een
nieuwe cursus die leeg begint met een hint, duidelijke knoppen tussen de twee inlogschermen, een bovenbalk met
schuine vlakken in beide huisstijlkleuren, en bij organisaties een oogje bij
het wachtwoord en een waarschuwing om de gegevens zelf door te geven. Nog open:

- **Nieuwe gebruikerstest** voor SC-002, SC-004, SC-006 en SC-007 van de spec.

## Cursusbibliotheek: duidelijk overnemen en beschikbaarheid op de card — gebouwd (spec 024)

Gebouwd met spec 024 (`specs/024-course-library-cards`): een cursus overnemen met één klik en een groene knop
"Overgenomen", pas bij "Aanpassen" een korte melding over de eigen kopie, titel, beschrijving en beschikbaarheid aanpassen op de card van een
eigen cursus, en geen versie of datum meer op de card. Nog open:

- **Usabilitytest met minstens 5 docenten** voor SC-001 en SC-002 van de spec.
- **Ander soort video op de Quest**: staat er een platte versie op de Quest terwijl het concept 360° is (of andersom), dan
  staat dat niet meer in de bibliotheek (research R7). Zo nodig een plek in de editor geven.

## Videobibliotheek: slepen, uploaden en aanpassen op de card — gebouwd (spec 023)

Gebouwd met spec 023 (`specs/023-video-library-cards`): video's slepen of kiezen, een stap per video in het venster
"Video toevoegen", voortgang die blijft staan tot je hem sluit of 5 seconden nadat alles gelukt is, en naam, beschrijving
en beschikbaarheid aanpassen op de card. De cursuseditor gebruikt hetzelfde venster en dezelfde voortgang. De
beschikbaarheid heet overal Privé, Selectief en Publiek. Nog open:

- **Usabilitytest met minstens 5 docenten** voor SC-001 tot en met SC-003 van de spec.
- **`docs/requirements.docx`** noemt nog de oude namen van de beschikbaarheid en het sorteren op uploaddatum. Dat bestand
  werkt de gebruiker zelf bij.

## Handmatige test van spec 010 (gedeelde cursussen overnemen als verwijzing)

Spec 010 (`specs/010-course-reference-takeover`, FR-12 deel 2) is gebouwd op 2026-11-27. De
geautomatiseerde tests slagen (backend, frontend en de e2e-tests van 003, 006, 009 en 010). Van de
handmatige scenario's 1–18 van `specs/010-course-reference-takeover/quickstart.md` (taak T063) zijn
op 2026-11-27 1–3 en 5–18 goed bevonden (resultaten in de quickstart). Nog open: 4 en het Quest-deel
van 8, 9 en 11 (Quest) en de SQL-controle uit de quickstart (`addedAt`, `courseVersionId`,
`declinedCourseVersionId`). Update: de Quest-scenario's (4, 8, 9, 11) zijn op 2026-11-27 getest; open
is alleen nog de SQL-controle. Ook nog open (taak T060):
de usability-omgeving heeft nog geen overgenomen cursus met een nieuwere versie.

De open punten uit spec 009 (research R13) zijn in spec 010 uitgewerkt:

- Een verwijzing blijft op de gekozen versie werken als de eigenaar de cursus beperkt, onpubliceert of
  verwijdert, of als de eigenaar zelf verwijderd wordt; de ontvanger ziet waarom er geen nieuwe
  versies meer komen (spec 010, User Story 4).
- De toestemming voor beperkte video's volgt uit de gekozen versie van de verwijzing; er is geen
  aparte tabel (spec 010, research R2). In spec 011 zijn de kopie en haar eerste versie het bewijs.
- Spec 011 kan een verwijzing omzetten naar een kopie zonder bestaande gegevens om te zetten (spec
  010, research R13).

## Eigen kopie van een overgenomen cursus bij aanpassen (FR-12, deel 3, spec 011) — gebouwd

Spec 011 (`specs/011-course-reference-copy`) is gebouwd op 2026-11-27: "Aanpassen" in het venster van
een overgenomen cursus geeft een eigen kopie van de gekozen versie (versie 1 gepubliceerd, versie 2 als
concept), met "Gebaseerd op <cursus> van <organisatie>". De kopie is nooit te delen en krijgt geen
nieuwe versies; meegekregen video's blijven werken, ook na beperken. Van de handmatige scenario's van
`specs/011-course-reference-copy/quickstart.md` (taak T049) zijn op 2026-11-27 1–3 en 5–12 goed
bevonden (resultaten in de quickstart). Scenario 4 (Quest) is op 2026-11-27 getest. Nog open: de
SQL-controle uit de quickstart.

## Platte video's naast 360°-video's (FR-19, spec 012) — gebouwd

Wens van de stakeholder (2026-11-30): ook gewone, platte video's gebruiken, handig voor demo's.
Vastgelegd in `docs/requirements.docx` als FR-19 (CMS) en FR-10-VR (Quest); FR-13 verwijst ernaar.
Spec 012 (`specs/012-flat-video-mode`) is op 2026-11-30 gespecificeerd, verduidelijkt, gepland,
geanalyseerd en gebouwd. De geautomatiseerde tests slagen (backend, frontend en de e2e-tests van 002,
004, 006, 009, 010, 011 en 012). De handmatige scenario's 1–8 van
`specs/012-flat-video-mode/quickstart.md` (taak T069) zijn op 2026-11-30 goed bevonden. Na de test
toont de videokeuze bij video's van het andere soort alleen nog het label "360°"/"Plat" (geen
tussenkop en uitlegzin meer). Wensen uit de test staan hieronder: eigen cursussen in de
cursusbibliotheek, zoeken op "plat"/"360" en het drukke venster van een overgenomen cursus (UI-refactor). Kern: het CMS
bepaalt het type bij het uploaden (beeld zoals je het ziet precies 2:1 = 360°, anders plat; ligt
daarna vast), een cursus is nooit gemengd, labels en filters in bibliotheken en overzicht, en
`videoMode` per cursus in de Quest-API. Het contract van spec 007 is al bijgewerkt. Daarna volgt de
Quest-spec (zie `docs/backlog-quest-app.md`, "Platte video's (pancake mode)").

## Eigen cursussen in de cursusbibliotheek tonen, apart van de rest

Uit de handmatige test van spec 012 (2026-11-30, stap 4). Wens: in de cursusbibliotheek ook alle
eigen cursussen tonen, niet alleen de eigen cursussen die gedeeld zijn, duidelijk gescheiden van de
cursussen van andere organisaties (bijvoorbeeld onder een eigen balk of kop). Nu staat een eigen
cursus er alleen in als hij Publiek of Selectief is (spec 009, FR-014).
Uitzoeken: wat bij een eigen cursus zonder live versie (alleen concept) of met Privé staat, of de filters en zoeken over beide delen werken, en of een aangepaste kopie
(spec 011, nooit in de bibliotheek) er dan wel in hoort als eigen cursus.

**Stand na spec 016:** grotendeels ingelost. De cursusbibliotheek heeft nu de tabbladen "Mijn
cursussen" (alle eigen cursussen en kopieën, ook concepten en Privé),
"Overgenomen" en "Ontdekken" (alleen cursussen van andere organisaties), met zoeken en filters per
tabblad. Nog open: of andere organisaties eigen cursussen ook zonder live versie moeten kunnen zien
(nu niet).

## Zoeken op "plat" of "360" in de video- en cursusbibliotheek — gebouwd (spec 018)

Gebouwd met spec 018 (`specs/018-editor-library-polish`): "plat", "platte", "360", "360°" en "360
graden" (of een deel ervan) vinden het soort video in de videobibliotheek, de drie tabbladen van de
cursusbibliotheek en de videokeuze van de editor; een cursus zonder video's telt als 360°, net als bij
het filter.

Uit de handmatige test van spec 012 (2026-11-30, stap 6). Het filter "Soort video" werkt, maar wie
"plat" of "360" in het zoekveld typt, krijgt niets (zoeken kijkt alleen naar naam, beschrijving en
organisatie). Wens: zoeken vindt ook het soort video, in de videobibliotheek, de cursusbibliotheek en
de videokeuze van de editor (bijvoorbeeld "plat", "platte", "360", "360°"). Let op dat een naam met
"360" erin dan ook gevonden wordt; dat is waarschijnlijk prima.

## Koppeling tussen oude en nieuwe cursus op de Quest na aanpassen

Besloten bij spec 011 (2026-11-27, research R7): de Quest-API verandert niet. Na "Aanpassen" ziet een
Quest de kopie als nieuwe cursus (opnieuw downloaden) en de oude overgenomen cursus als cursus die niet
meer in het CMS staat. Wens: de Quest herkent dat de nieuwe cursus de oude vervangt (bijvoorbeeld een
veld `replacesCourseId` in de lijst), zodat de docent niet twee keer dezelfde cursus ziet. Vraagt een
afgesproken wijziging van het API-contract (spec 007) en de Quest-app; zie ook
`docs/backlog-quest-app.md`.

## Een aangepaste kopie delen met andere organisaties

Besloten bij spec 011 (2026-11-27, Clarifications): een kopie kan niet gedeeld worden en komt nooit in
de cursusbibliotheek (spec 009, FR-014 d). De toestemming voor meegekregen video's geldt alleen voor de
organisatie die aanpaste. Als dit ooit gewenst is: eerst uitzoeken wat er met meegekregen video's moet
gebeuren (toestemming van de oorspronkelijke eigenaar).

## Nieuwe versies van een overgenomen cursus automatisch gebruiken

Besloten bij spec 010 (2026-11-27): een organisatie met een overgenomen cursus kiest bij elke nieuwe
versie van de eigenaar zelf of zij die gebruikt. Wens: per overgenomen cursus een instelling
"Nieuwe versies automatisch gebruiken" (standaard uit), zodat een organisatie die altijd de nieuwste
versie wil niet steeds dezelfde melding krijgt. Uitzoeken: wat er op de Quests gebeurt als een
nieuwe versie midden in een lesperiode binnenkomt.

## Handmatige test van spec 009 (cursussen delen en de cursusbibliotheek)

Spec 009 is gebouwd en de geautomatiseerde tests slagen (backend, frontend en de e2e-tests van 003, 006
en 009). Van de handmatige scenario's 1–16 van `specs/009-course-sharing-library/quickstart.md` (taak
T062) zijn op 2026-11-27 1–9, 11–13, 15 en 16 goed bevonden (resultaten in de quickstart). Nog
open: 10 (het venster van een cursus in de bibliotheek vóór toevoegen), 14 (Quest; op 2026-11-27 getest en goed)
(Quest) en de SQL-controle uit de quickstart.

Ook nog open uit spec 009 (taak T058): de usability-omgeving heeft nog geen gedeelde cursus van een
tweede organisatie, dus de cursusbibliotheek is daar leeg tot iemand zelf een cursus deelt.

## Een cursus verwijderen vanuit de editor — gebouwd (spec 018)

Gebouwd met spec 018 (`specs/018-editor-library-polish`): een rode prullenbak in de kop
in de kop van de editor, met dezelfde bevestiging als het prullenbakje in "Mijn cursussen" (één keer
gemaakt in `frontend/src/lib/courseDelete.js`); daarna terug naar "Mijn cursussen".

Uit de handmatige test van spec 010 (2026-11-27, scenario 16). Een cursus verwijderen kan nu alleen
met het prullenbakje in het cursusoverzicht (`frontend/src/views/CoursesView.vue`). Wens: ook in de
editor (bijvoorbeeld in het menu bij de naam of het publicatiemenu), met dezelfde bevestiging als in het
overzicht (ook de zinnen over de VR-brillen, de bibliotheek en de ontvangers). Meenemen in de
UI-refactor van de cursus-editor.

## Teksten nalopen in het CMS

Verzamelplek voor teksten die korter, duidelijker of beter verwoord kunnen (NFR-03). Bij het oppakken
alle punten in één keer nalopen, en de teksten in de contracten (`specs/*/contracts/ui.md`) en de tests
meenemen.

- **Waarschuwing bij delen van beperkte video's** (handmatige test 009, scenario 4): "Video's die niet
  Publiek zijn" (`frontend/src/components/SharedVideosWarningDialog.vue`) heeft veel
  tekst.
- **Bevestiging "Hele cursus verwijderen?" bij een cursus met ontvangers** (handmatige test 010, scenario
  16): veel tekst. De zinnen over de VR-brillen, de cursusbibliotheek en de organisaties die de cursus
  hebben overgenomen worden achter elkaar gezet (`deleteConfirmation` in
  `frontend/src/lib/courseDelete.js`, sinds spec 018 gedeeld door "Mijn cursussen" en de editor;
  `receiversSentence` in `frontend/src/lib/courseReference.js`). Hetzelfde geldt waarschijnlijk voor
  "Van bril halen" (`frontend/src/editor/UnpublishDialog.vue`).

## Iconen voor eigen, overgenomen en aangepaste cursussen — gebouwd (spec 018)

Gebouwd met spec 018 (`specs/018-editor-library-polish`): dezelfde iconen ook in de kop van de editor
(gebouw of kopie voor de naam, de tekst als tooltip en in het menu bij de naam), bovenaan het venster
van een gedeelde cursus ("Gedeeld door …", wereldbol) en van een overgenomen cursus (link); groter op
de kaarten (18 px). Ook bij video's: gebouw = eigen, wereldbol = van een andere organisatie, in de
videobibliotheek, het venster van een video en de videokeuze.

Uit de handmatige test van spec 011 (2026-11-27, scenario 7). Of een cursus een eigen origineel is,
een overgenomen cursus (spec 010) of een eigen kopie van een overgenomen cursus (spec 011), staat nu
overal in tekst ("Eigen", "Overgenomen van …", "Gebaseerd op …"). Wens: één duidelijk icoon per soort,
op dezelfde plek in het cursusoverzicht, de cursusbibliotheek en de editor, met de tekst als tooltip of
toelichting. Samen oppakken met "Cursusoverzicht: eigen en overgenomen cursussen in dezelfde opmaak"
en de UI-refactor van de cursus-editor.

Stand 2026-12-08: in het cursusoverzicht gebouwd met spec 015 (`specs/015-course-overview-cards`):
icoon plus tekst op elke kaart (gebouw = eigen, kopie = eigen kopie, link = overgenomen). Nog open: de
cursusbibliotheek en de editor; de kaart (`frontend/src/components/CourseCard.vue`) is daarvoor
herbruikbaar.

## UI en standaardlogo's afstemmen op NRZ (met Claude Studio)

Wens van 2026-12-04. De eindstakeholder is de NRZ, dus de UI en de standaardlogo's moeten bij de NRZ
passen, zowel in het CMS als in de VR-app (Quest). Plan: met Claude Studio naar de UI van beide kijken.
Samen oppakken met de UI-refactor van de cursus-editor (hieronder) en de Quest-redesign
(`docs/backlog-quest-app.md`, "Redesign: alle schermen in één stijl").

Nog een vraagteken: of de huisstijl (kleuren en logo) naar de beheerder moet, in plaats van dat elke
organisatie hem zelf instelt. Uitzoeken: wat dat betekent voor organisaties die nu een eigen huisstijl
hebben, en of het één huisstijl voor iedereen wordt of een huisstijl per organisatie die alleen de
beheerder kan wijzigen.

Stand 2026-12-08 (spec 015, `specs/015-course-overview-cards`): de standaardhuisstijl van het CMS is NRZ.
Standaardlogo is het NRZ-schild (`frontend/public/default-logo.png`, uitgesneden uit
`docs/NRZ stylesheet/Logo_NRZ_los.png`), op de inlogpagina's het volledige logo met tekst
(`default-logo-full.png`); standaardkleuren donkerblauw #0E4194 en lichtblauw #009FE3. Organisaties met
een eigen huisstijl houden die. Tekst op een huisstijlkleur krijgt nu altijd de best leesbare kleur
(`inkFor`). Nog open:
- **NRZ bevestigt het losse schild**: in de aangeleverde documenten staat het schild steeds met tekst.
  Mag het niet los, vervang dan `default-logo.png` door het volledige logo.
- De redesign van CMS en VR-app met Claude Studio, het lettertype van de NRZ, en de vraag of de huisstijl
  naar de beheerder gaat.

## UI-refactor van de cursus-editor — deels gebouwd (spec 020, 021 en 022)

Gebouwd met spec 020 (`specs/020-editor-topbar`): "Opslaan" altijd groen, een eigen knop voor de beschikbaarheid
(ook vóór het publiceren), de prullenbak links met "Hele cursus verwijderen", "nog te doen" als vinkje of rode
cirkel met aantal, "Canvas ordenen" rechtsonder, en één weergave (canvas met paneel). De knoppen rechts staan vast.

Gebouwd met spec 021 (`specs/021-publish-title-menu`): één publiceerknop met drie toestanden die eerst zelf opslaat,
titel en beschrijving in een titelmenu die vanzelf worden opgeslagen, daar ook de beschikbaarheid, de versie en "Cursus
verwijderen", een duidelijke terugknop met drie keuzes, en een topbar van altijd één regel, met de knoppen direct na de titel.

Gebouwd met spec 022 (`specs/022-editor-sidebar-blocks`): "Videoblok" en "Vraagblok" met overal dezelfde kleur en
hetzelfde icoon, goede antwoorden groen en foute rood, een duidelijker "Gaat naar"-menu, uploaden vanuit het videoblok,
"Startonderdeel" bovenaan en een kort keuzemenu op het canvas.

Vervolg, bewust buiten spec 020, 021 en 022 gelaten:

- **Nieuwe usabilitytest** met minstens 5 docenten, voor SC-001 tot en met SC-004 van spec 021 en van spec 022.
- **"Mijn cursussen"** gebruikt voor de beschikbaarheid nog de oude namen; daar ook de iconen van spec 020 op de
  kaarten (`frontend/src/components/AvailabilityBadge.vue`, met `iconOnly`).


Uit de handmatige tests van specs 009–011 (2026-11-27). Door de laatste features is de kop van de
editor vol geraakt, en er komt steeds iets bij (spec 011: "Gebaseerd op …"). Bij een refactor eerst
alles op een rij zetten wat er in de editor kan staan, en per onderdeel kiezen of het in de kop, een
menu, een paneel of een venster hoort. De bugs "lange videonaam duwt de cursus-editor naar rechts" en
"bovenbalk van de cursus-editor verspringt bij opslaan" zijn opgelost in spec 018.

Wat er nu in de editor kan staan (`frontend/src/editor/`):

- **Kop**
  - Terugknop "Cursusbibliotheek" (spec 021).
  - Titelknop, en het titelmenu (spec 021 en 027): titel, beschrijving, versie, de
    herkomst bij een kopie, en "Cursus verwijderen".
  - Knop voor de beschikbaarheid: Privé, Selectief of Publiek (spec 020).
  - Publiceerknop: Publiceren, Bijwerken of Gepubliceerd, met "Van bril halen" in het menu (spec 021).
  - Ongedaan maken en Opnieuw.
  - Controlestatus (vinkje, of een rode cirkel met het aantal en de lijst van punten).
  - Melding "Opgeslagen" / "Opgeslagen, nog N punten open" (sinds spec 018 onder de knop
    Opslaan, buiten de rij).
  - Opslaan.
- **Canvas**
  - Rechtsonder: inzoomen, uitzoomen, alles tonen en "Canvas ordenen" (spec 020).
  - Onderdelen (video en vraag) met badges: start, einde, problemen.
  - Video-thumbnails, ook van video's die niet meer beschikbaar zijn, of die een kopie van het
    origineel meekreeg.
  - Verbindingen, het verbindmenu, het paneel om een onderdeel te bewerken, en de
    videokeuze.
- **Vensters**
  - Publiceren: een korte bevestiging, bij een kopie met de uitleg dat hij niet gedeeld kan worden.
  - "Nog niet klaar om te publiceren".
  - Waarschuwing over beperkte video's.
  - Organisaties kiezen, bij "Selectief".
  - Van de bril halen.
  - "Cursus is intussen gepubliceerd".
  - Waarschuwing bij het weghalen van een video die niet meer gekozen kan worden.
- **Elders, maar hoort bij dezelfde vormgeving**
  - De hint "Jullie hebben al een aangepaste kopie van deze cursus" in het venster van de
    bibliotheek (handmatige test 011, scenario 11: kan duidelijker).
  - De vensters van een overgenomen cursus.
  - **Het venster van een overgenomen cursus is echt heel druk** (handmatige test spec 012,
    2026-11-30, stap 7): thumbnail, pil "Overgenomen van", label 360°/Plat, beschrijving, vijf
    gegevens, de uitleg over een nieuwe versie, de waarschuwing over een ander soort video en
    drie knoppen staan allemaal in één venster. Bij de refactor dit venster als eerste opnieuw
    indelen.
- **Labels sinds spec 012**: "360°"/"Plat" in de kop van de editor en in de videokeuze; bij het
  opnieuw indelen van de kop meenemen.

## Waarschuwing bij delen: ook de al gedeelde video's tonen

Uit de handmatige test van spec 009 (2026-11-27, scenario 6). Bij een nieuwe versie noemt de
waarschuwing alleen de beperkte video's die nu nieuw gedeeld worden. Wens: onder die lijst ook tonen
welke beperkte video's al eerder met deze organisaties gedeeld waren (bijvoorbeeld "Al gedeeld: …"),
zodat de eigenaar het hele plaatje ziet. Uitzoeken: of de server die lijst meestuurt (nu alleen de
video's die bevestigd moeten worden, specs/009 FR-010).

## Cursusoverzicht: eigen en overgenomen cursussen in dezelfde opmaak — gebouwd (spec 015)

Gebouwd op 2026-12-08 met spec 015 (`specs/015-course-overview-cards`): elke cursus (eigen, eigen kopie,
overgenomen) staat als dezelfde kaart op "Cursussen", met thumbnail, logo van de eigenaar, wat er op de
Quest staat en de beschrijving. Oorspronkelijke wens:

Uit de handmatige test van spec 010 (2026-11-27, scenario 3). Eigen cursussen (tekstregel met tellers
en status) en overgenomen cursussen (met afbeelding en pil) zien er in `frontend/src/views/CoursesView.vue`
heel anders uit. Wens: eigen cursussen ook in de opmaak van de overgenomen cursussen, met afbeelding,
maar beide rijen iets minder dik.

## Kiezen bij een nieuwe versie eenvoudiger

Uit de handmatige test van spec 010 (2026-11-27, scenario 9). Nu kiest een organisatie met een
overgenomen cursus bij een melding "Nieuwe versie gebruiken" of "Huidige versie houden". "Huidige
versie houden" verandert de versie niet (die verandert nooit vanzelf); het laat alleen de melding en
de teller verdwijnen (specs/010 FR-015). Daarna staat "Nieuwe versie gebruiken" er nog, wat dubbel
voelt. Voorstel: alleen een knop "Overstappen naar de nieuwe versie"; zolang je niet klikt, houd je je
versie. Ook bevestigd in de Quest-test (2026-11-27): "Huidige versie houden" voelt nutteloos, houden
hoort de standaard te zijn. Uitzoeken: hoe de melding en de teller dan verdwijnen (bijvoorbeeld zodra je de cursus hebt
geopend, of met een "Melding sluiten"-kruisje), zodat de teller niet blijft staan.

## Inhoud van een gedeelde cursus alleen-lezen bekijken

Besloten bij spec 009 (2026-11-26): in de cursusbibliotheek ziet een andere organisatie nu alleen
een samenvatting van een gedeelde cursus (naam, beschrijving, eigenaar, versie, datum, aantal
onderdelen en video's). Wens: de volledige inhoud van de live versie alleen-lezen bekijken
(onderdelen, vragen, antwoorden, verbindingen, video's met thumbnails), zodat een organisatie beter
kan beslissen of zij de cursus overneemt. Uitzoeken: de thumbnails van video's die niet algemeen
beschikbaar zijn worden dan zichtbaar; de waarschuwing bij delen (spec 009, FR-009 t/m FR-011) moet
dat dan ook zeggen. Past mogelijk bij deel 2 (overnemen).

## Lijnen verplaatsen en lijnstijl

Een pijl in de cursus-editor buigen of verleggen met een sleepbaar tussenpunt, en kiezen tussen
vloeiende of hoekige lijnen. Is al eens gebouwd, maar weer verwijderd omdat het slepen in de browser
niet goed werkte (verbeterronde feature 005).

## Tags en groepen voor video's

Video's die bij elkaar horen in een groep zetten of een tag geven, zodat je in de videobibliotheek
beter kunt filteren. Een hele groep kan dan in één keer gedeeld worden in plaats van elke video los.

## Theorieboek

Het theorieboek moet in de applicatie komen, met standaardvragen die je in de applicatie kunt
gebruiken (bijvoorbeeld als vraag in een cursus). Zo sluit de vraagstijl aan bij bijvoorbeeld het
examen. De stakeholder kijkt hier nog naar.

Aangescherpt op 2026-12-10: de vragen worden afgeleid van het theorieboek, en per hoofdstuk staan er
standaardvragen klaar die cursusmakers in hun cursus kunnen gebruiken, in plaats van zelf vragen te
verzinnen. Zo kan de kwaliteit van de NRZ gewaarborgd worden.

- **Wie maakt en beheert de standaardvragen**: de NRZ of de beheerder, niet de organisaties zelf.
  Uitzoeken of een organisatie een standaardvraag mag aanpassen (en of het dan nog een NRZ-vraag
  heet), en wat er gebeurt met cursussen die een standaardvraag gebruiken als die vraag later wijzigt
  (vergelijk de versies bij overnemen, FR-12).
- **Zelf vragen maken blijft (waarschijnlijk) kunnen**: uitzoeken met de stakeholder of eigen vragen
  naast de standaardvragen toegestaan blijven, en of ze dan zichtbaar anders zijn.

- **Eerst onderzoek**: hoe het theorieboek erin komt (welke inhoud, welke vorm, rechten van de NRZ),
  en hoe de standaardvragen in een cursus gebruikt worden.
- **Vast onderdeel: een sjabloon voor vraag en antwoord**: elke standaardvraag volgt hetzelfde
  sjabloon (vraag, antwoorden, het goede antwoord), zodat vragen overal hetzelfde werken.
- **Per hoofdstuk**: de vragen horen (waarschijnlijk) bij een hoofdstuk van het theorieboek, en je
  kunt op hoofdstuk filteren.
- **Video's per hoofdstuk (misschien)**: een video krijgt het hoofdstuk waar hij het meest over gaat,
  zodat je ook in de videobibliotheek op hoofdstuk kunt filteren. Hangt samen met "Tags en groepen
  voor video's".

## Video's afspelen in het CMS

Wens van 2026-12-10: cursusmakers moeten een video in het CMS kunnen afspelen, zodat ze precies weten
wat erin zit voordat ze hem in een cursus gebruiken. Dit draait een eerder besluit om: specs 002
(FR-018), 003, 009 en 014 sloten afspelen in de browser uit; nu is er alleen de thumbnail.

- **Waar**: in de videobibliotheek, de cursusbibliotheek (bij een gedeelde cursus) en de videokeuze
  van de cursus-editor.
- **360° en plat**: een platte video kan in een gewone videospeler; een 360°-video vraagt een speler
  waarin je kunt rondkijken (of eerst de platte, vervormde weergave).
- **Toegang**: alleen video's die de organisatie mag gebruiken (eigen, Publiek, gedeeld);
  het videobestand via nginx zoals in de constitution, met dezelfde toegangscontrole. Grote bestanden:
  streamen met `Range`, niet eerst helemaal downloaden.

## Feedback per antwoord in plaats van per vraag

Wens van 2026-12-10: elk antwoord krijgt een eigen feedbackregel, in plaats van één feedbacktekst per
vraag. Dit draait besluiten om in spec 004 (FR-017, feedback per vraag) en spec 007 (clarify: één
feedbacktekst per vraag in de download).

Stand 2026-12-23 (spec 022): het feedbackveld per vraag is uit de editor. Opgeslagen feedback blijft bewaard en cursisten
zien die nog, maar een docent kan haar niet meer invoeren of wijzigen. Tot feedback per antwoord er is, is FR-15-VR dus
niet volledig ingevuld. De afstemming met de stakeholder daarover staat nog open.

- **Cursus-editor**: bij elk antwoord een feedbackveld. Uitzoeken of elk antwoord feedback moet hebben
  (verplicht bij publiceren) of dat het optioneel blijft, en wat er gebeurt met bestaande vragen die
  nu één feedbacktekst hebben (bijvoorbeeld overnemen bij elk antwoord).
- **Quest-API**: `answers[].feedback` in het contract (spec 007), met de Quest-app samen afspreken
  (constitution: het contract wordt niet eenzijdig gewijzigd). Oudere Quest-apps moeten blijven werken,
  dus de feedback per vraag misschien nog een tijd meesturen.
- **Klassikale les (spec 017)**: de feedback die na het stemmen getoond wordt, wordt die van het
  gekozen antwoord.
- **Ook in de Quest-app**: zie `docs/backlog-quest-app.md`, "Feedback per antwoord (eerst CMS)".

## Cursussen en video's van verwijderde cursussen echt opruimen

Een verwijderde video blijft nu voorgoed op schijf staan als hij in een verwijderde cursus zat,
omdat de onderdelen van die cursus blijven bestaan. Dat moet opgeruimd worden; uitzoeken hoe dit
samengaat met delen en overnemen (FR-12) en versies (FR-11), en de constitution (principe V)
daarbij bijwerken.

Besloten bij feature 006 (2026-11-23): net als bij video's blijft een zacht verwijderde cursus
alleen bestaan zolang een andere organisatie hem via een verwijzing gebruikt (overnemen, FR-12).
Downloads op een Quest worden niet bijgehouden en tellen niet mee (de Quest houdt zijn eigen kopie,
FR-09-VR). Daarna mag een opruimstap de cursus met al zijn versies echt verwijderen, waarna ook de
video's die alleen daarin zaten opgeruimd kunnen worden. Principe V zegt nu nog dat het record
blijft bestaan; dat moet verduidelijkt worden naar "eerst zacht, echt weg als niemand hem meer
gebruikt" (zoals de opruimtaak voor videobestanden al doet).

Aangevuld bij spec 010 (2026-11-27, research R7): een cursus met zijn versies mag pas weg als geen
`OrganisationCourse`-rij van een actieve organisatie (verwijzing, `isOwner = FALSE`) er nog naar
wijst. Een versie die een verwijzing als `courseVersionId` heeft, moet altijd blijven, ook als het
geen live versie meer is.

## QR-code bij Quest koppelen

Wens van 2026-11-30, voor de Quest-app (zie `docs/backlog-quest-app.md`, "Koppelen met een QR-code
(passthrough)"). Op de pagina "Quest koppelen" naast de koppelcode een QR-code tonen die alleen die
koppelcode bevat, zodat een Quest 3/3S hem met de camera kan scannen. Een Quest 2 blijft de koppelcode
intypen; het API-contract (spec 007) verandert niet. De QR-code wordt in de browser gemaakt en verandert
mee als de koppelcode vernieuwd wordt.

Stand 2026-12-02: gebouwd in `specs/013-quest-link-qr-code`, samen met een korte uitleg over koppelen. De
QR-code bevat precies `LIFEGUARDVR:` + de koppelcode (`specs/013-quest-link-qr-code/contracts/qr-content.md`).
Staat er gewoon in (geen schakelaar). Nog te doen als de Quest-app met "QR-code scannen" er is: spec 013
Phase 7 (gezamenlijke test op 30–60 cm, e2e-tests).

## Overzicht van alle video's voor de beheerder — gebouwd (spec 014)

Wens van 2026-11-30. De beheerder heeft nu geen functies voor video's of cursussen (specs 009–011:
"de beheerder krijgt hier geen functies voor"). Wens: een overzicht van alle video's in het CMS, van
alle organisaties, met eigenaar, grootte, beschikbaarheid en waar ze gebruikt worden, zodat de beheerder
een goed beeld heeft van wat er daadwerkelijk op het CMS (en de schijf van de VPS) staat. De beheerder
kan er ook video's verwijderen, maar alleen met toestemming van of in overleg met de organisatie waar de
video van is. Uitzoeken: hoe die toestemming of communicatie gaat (een verzoek dat de organisatie in
het CMS bevestigt, of een melding achteraf), wat verwijderen betekent voor cursussen en overgenomen
versies die de video gebruiken (constitutie V, FR-13, FR-14), en of het in het actielogboek komt.
Hangt samen met "Zien waar een verwijderde video nog gebruikt wordt" en "Cursussen en video's van
verwijderde cursussen echt opruimen".

Aangevuld 2026-12-02 (wens): een "videobibliotheek" voor de beheerder als overzicht van wat er
werkelijk op de VPS staat:
- **Wat staat er**: alle video's van alle organisaties, ook zacht verwijderde, met bestandsgrootte,
  thumbnail, videotype (360°/plat), uploaddatum en eigenaar; totaal schijfgebruik (per organisatie en in
  totaal) en vrije ruimte op de VPS. Uitzoeken: ook bestanden op schijf zonder record in de database (of
  records zonder bestand) tonen, bijv. van afgebroken uploads.
- **Gebruik** (misschien): in welke cursussen en versies een video zit (ook overgenomen versies van
  andere organisaties) en eventueel hoe vaak hij gedownload is door Quests. Uitzoeken wat er nu al te
  meten is (nginx-logs, Quest-API) en of tellen privacy-afspraken raakt.
- **Beheren**: video's aanpassen (naam, beschrijving, beschikbaarheid/delen) en verwijderen, zacht en
  eventueel echt (bestand van schijf weg als niets hem meer gebruikt). Zelfde vragen als hierboven:
  toestemming of melding naar de organisatie, gevolgen voor cursussen en gepubliceerde versies
  (constitutie V), en actielogboek.

Opgepakt in spec 014 (`specs/014-admin-video-overview`, 2026-12-04): overzicht van alle video's met
gebruik in cursussen, wijzigen en verwijderen met dezelfde regels als de eigenaar, verwijderde video's
die nog op de server staan (alleen-lezen, met de cursussen die ze vasthouden) en de opslagruimte.
Niet in spec 014: toestemming van of melding aan de organisatie (de beheerder doet het direct en het
komt in het logboek), echt verwijderen, schijfgebruik per organisatie, bestanden zonder record,
downloads door Quests. Open vraag: zie "Beschikbaarheid wijzigen door de beheerder bespreken".

Spec 014 is gebouwd op 2026-12-04: pagina "Video's" in het beheer (`/admin/videos`). De
geautomatiseerde tests slagen (backend, frontend en de e2e-tests van 003 en 014) en de handmatige
controle (stap 1–9 van `specs/014-admin-video-overview/quickstart.md`) is op 2026-12-04 goed
bevonden. Opmerkingen daaruit: zie "Videooverzicht beheerder: verbeteringen".

## Videooverzicht beheerder: verbeteringen — gebouwd

Uit de handmatige test van spec 014 (2026-12-04):
- **Knoppen op de kaart**: "Wijzigen" en "Verwijderen" rechts op elke kaart in de lijst van
  `/admin/videos`, zodat de beheerder niet eerst het venster hoeft te openen.
- **Gepubliceerd of concept**: "In 2 cursussen" zegt niet dat maar één ervan gepubliceerd is.
  Onderscheid maken, bijvoorbeeld "In 2 cursussen (1 gepubliceerd)" in de lijst en een label
  "Concept" / "Gepubliceerd" per cursus in het venster. Uitzoeken hoe overgenomen versies tellen.
- **Logboek breder**: het logboek gebruikt de breedte van het scherm niet; de details lopen onder
  elkaar terwijl links en rechts nog veel ruimte is.

Gebouwd op 2026-12-04 binnen spec 014 (contracts/ui.md en api.md bijgewerkt): knoppen "Wijzigen" en
"Verwijderen" rechts op de kaart; "(gepubliceerd)", "(concept)" of "(<p> gepubliceerd)" achter het
aantal cursussen en een label "Gepubliceerd" of "Concept" per cursus in het venster. Een cursus telt
als gepubliceerd als de video in de live versie of in een overgenomen versie staat. Het logboek is
tot 1440 px breed en alleen de details lopen door. Met spec 026 vervalt "Wijzigen": de beheerder wijzigt op
dezelfde kaart als in de videobibliotheek.

## Beschikbaarheid wijzigen door de beheerder bespreken

Besloten bij spec 014 (2026-12-04): de beheerder kan de beschikbaarheid van elke video wijzigen, met
dezelfde regels en bevestiging als de eigenaar (`specs/014-admin-video-overview`, FR-009a). Dit moet
nog met de stakeholder besproken worden: mag de beheerder bepalen wie de video van een organisatie
ziet, of alleen de eigenaar? Bespreek dan ook of de organisatie toestemming moet geven of een melding
moet krijgen als de beheerder haar video wijzigt of verwijdert (de oorspronkelijke wens van 2026-11-30
noemde "alleen met toestemming van of in overleg met de organisatie"; bij de handmatige test van
2026-12-04 kwam weer naar voren dat een organisatie een melding zou moeten krijgen als de beheerder
haar video verwijdert). Valt de keuze anders uit, dan
FR-009a in spec 014 aanpassen of schrappen.

## Zien waar een verwijderde video nog gebruikt wordt

Een verwijderde video blijft beschikbaar zolang een cursus hem gebruikt (zachte verwijdering,
FR-13). Als zo'n video echt weg moet, bijvoorbeeld omdat hij fout of ongewenst is, moet de eigenaar
nu zelf uitzoeken in welke cursussen hij nog zit. De eigenaar wil bij een verwijderde video kunnen
zien waar hij nog gebruikt wordt (welke cursussen en versies, ook van andere organisaties), zodat
dit zonder zoeken op te lossen is. Uitzoeken hoeveel de eigenaar van andermans cursussen mag zien,
en of de eigenaar het gebruik ook zelf kan beëindigen of alleen een verzoek kan sturen.

## Versiegeschiedenis bekijken en een oude versie opnieuw publiceren (FR-11b)

Afgesplitst van FR-11 op 2026-11-24 en op Could gezet: het belangrijke deel van FR-11 (verder werken
naast de live versie, zien welke versie op de Quest staat) is gebouwd in spec 006; een
geschiedenisscherm is vooral een vangnet en kan snel onhandig worden voor docenten. Het gaat om:
per cursus de gepubliceerde versies zien (nummer, datum, live of offline), een oude versie alleen-lezen
bekijken, en een oude versie opnieuw publiceren. Bij dat laatste moet een video die intussen is
verwijderd eerst vervangen worden (FR-13, constitutie principe V).

Er staat geen gat open: sinds spec 006 blijft elke gepubliceerde versie volledig bewaard (eigen
onderdelen, antwoorden, verbindingen, posities, nummer en datum) en verandert nooit, en de code leest
van de oude versies alleen de hoogste. Een latere feature hoeft alleen het scherm en het terugzetten te
bouwen; `copyVersionAsDraft` in `backend/src/modules/courses/courseRepository.js` kopieert al een versie
naar een nieuw concept.

Kleinere variant als er alleen een vangnet nodig is: in het publicatiemenu "Concept terugzetten naar de
live versie" (het concept verknoeid → terug naar wat er op de Quest staat), zonder versielijst. Een
kant-en-klare Spec Kit-prompt voor de volledige variant is op 2026-11-24 geschreven (Claude-sessie over
spec 006).

## Beveiliging: bevindingen uit de securitytest

Uit de lokale beveiligingstest van 2026-12-04 (`docs/security-test-2026-12-04.md`, tegen de
e2e-omgeving). De applicatielogica (inloggen, scheiding tussen organisaties en beheerder, injectie)
is goed; wat overblijft is hardening en controles op de live VPS:

- **F1 (middel) — beveiligingsheaders** — gedaan op 2026-12-10: `X-Frame-Options`,
  `X-Content-Type-Options`, `Referrer-Policy` en een CSP in het `server`-blok van
  `nginx/default.conf` en `nginx/default.prod.conf`. Oorspronkelijk: geen `X-Frame-Options`,
  `Content-Security-Policy`, `X-Content-Type-Options` en `Referrer-Policy`. Toevoegen in het nginx-`server`-blok (of op de
  buitenste VPS-webserver): minimaal `X-Frame-Options: DENY` (of CSP `frame-ancestors 'none'`),
  `X-Content-Type-Options: nosniff` en een CSP. Na toevoegen de CSP testen tegen de frontend
  (thumbnails, logo's, uploads) en de e2e-tests draaien.
- **F4 (info) — nginx-versie** — gedaan op 2026-12-10: `server_tokens off;` in `nginx/nginx.conf`.
- **F2 (laag) — limiet op inlogpogingen**: bewust niet in FR-018. Op de live site een
  snelheidslimiet per IP op `/api/auth/*` (bijv. op de buitenste webserver) of een oplopende
  vertraging. Afstemmen met Geert-jan (eigenaar VPS).
- **F3 (laag/info) — HSTS en TLS**: op de live buitenste webserver controleren (bijv. SSL Labs):
  `Strict-Transport-Security` aan, alleen TLS 1.2/1.3. Vraagt toestemming voor een lichte test op de
  live site (stap 3 uit het testverslag).
- **F5 (info) — koppelcode is een geheim**: een nieuwe koppelcode aanmaken kan al (FR-01-VR); alleen
  in de uitleg duidelijk maken dat de code geheim moet blijven.

F1 en F4 zijn gedaan (2026-12-10); F2 en F3 vragen een afspraak over de live VPS. Hoort bij hetzelfde
rijtje als "Fingerprint-controle bij de deploy weer aanzetten".

## Fingerprint-controle bij de deploy weer aanzetten (deze week)

De deploy-stap in `.github/workflows/ci.yml` gaf een fout dat de fingerprint van de VPS niet
herkend werd. Tijdelijk (2026-11-25) is de regel `fingerprint: ${{ secrets.VPS_HOST_FINGERPRINT }}`
uitgecommentarieerd, zodat de deploy werkt. Zonder die regel controleert de deploy niet of hij met
de echte VPS praat, dus dit moet terug zodra de product owner er weer is.

Te doen: de juiste fingerprint ophalen (alleen het `SHA256:...`-deel, van het sleuteltype dat de
server bij het verbinden gebruikt, meestal ed25519), bijvoorbeeld op de VPS met
`ssh-keygen -l -f /etc/ssh/ssh_host_ed25519_key.pub | cut -d ' ' -f2`. Die waarde opslaan als secret
`VPS_HOST_FINGERPRINT`, de regel weer aanzetten en een deploy draaien om te controleren.

## Bug: CI maakt een release zonder op de tests te wachten — opgelost

Gevonden op 2026-12-10. In `.github/workflows/ci.yml` wacht de job **Release** alleen op **Audit**
(`needs: audit`), en Audit alleen op Lint. Sinds Lint naar voren is gezet (commit 8e5de2d) kan een
push naar `main` dus een nieuwe versie met images op GHCR zetten terwijl Build, Tests en de
e2e-tests nog lopen of zelfs falen. Oplossing: Release laten wachten op alle jobs, bijvoorbeeld
`needs: [audit, e2e]` (e2e wacht al op Tests en Build). Opgelost op 2026-12-10 op die manier;
`docs/ci.md` is bijgewerkt.

## Bug: lange videonaam duwt de cursus-editor naar rechts — opgelost (spec 018)

Gevonden op 2026-11-25. Is de naam van een video in de cursus-editor te lang, dan wordt alles rechts
van het paneel te ver naar rechts geschoven. Een lange naam moet binnen het paneel blijven (afkappen of
afbreken) zonder de rest van de layout te verschuiven. Opgelost met spec 018
(`specs/018-editor-library-polish`): de naam wordt afgekapt met "…" en staat volledig in de tooltip, in
het paneel, het blok op het canvas, het venster, de lijst en de videokeuze, bij 1024–1920 px.

## Bug: bovenbalk van de cursus-editor verspringt bij opslaan — opgelost (spec 018)

Gevonden op 2026-11-25. Bij het opslaan in de cursus-editor verandert de hele layout van de bovenbalk.
De bovenbalk moet tijdens en na het opslaan dezelfde indeling houden. Opgelost met spec 018
(`specs/018-editor-library-polish`): de controlestatus en de knoppen Opslaan en Publiceren zijn altijd
zo breed als hun langste tekst, de melding "Concept opgeslagen" staat onder de knop Opslaan, en de
publicatiestatus heeft een vaste hoogte.

## Webserver van de VPS: meer verbindingen voor klassikale lessen (alleen als het nodig is)

Uit spec 017 (`specs/017-classroom-session`, research R19), 2026-12-09. Voor een klassikale les hoeft
aan de webserver van de VPS niets te veranderen: HTTP/1.1 en de time-out van 300 s staan er al, en
het CMS zet de buffering zelf per verbinding uit (`X-Accel-Buffering: no`).

Alleen bij de volle schaal (10 lessen tegelijk met elk 100 telefoons) kan de webserver van de VPS te
weinig verbindingen toestaan: elke open verbinding van een telefoon of schoolscherm kost er twee. Eén
klas van ongeveer 40 past ruim binnen de standaard.

Pas oppakken als de belastingtest in productie (`specs/017-classroom-session/quickstart.md`,
"Belasting") fouten of trage telefoons geeft. Dan aan Geert-jan vragen om de verbindingslimiet van
de webserver van de VPS op minstens 2500 te zetten, en het in `docs/deployment-vps.md` (stap 8)
noteren. Live is die webserver LiteSpeed (gecontroleerd op 2026-12-10), geen nginx; hoe de limiet
daar heet, weet Geert-jan.
