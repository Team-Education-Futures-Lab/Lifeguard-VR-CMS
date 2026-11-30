# Backlog

Uitgestelde wensen voor de Quest-app. Een item hier is nog geen afspraak; het gaat via de Spec Kit-flow
zodra het wordt opgepakt.

Dit bestand staat ook in de CMS-repository als `docs/backlog-quest-app.md`. Werk bij elke wijziging
beide bij (constitutie 1.2.0, Ontwikkelworkflow).

## Platte video's (pancake mode) — CMS-spec 012 gebouwd, nu de Quest-spec

Wens van de stakeholder (2026-11-30): naast 360°-video's ook gewone, platte video's ("pancake") kunnen
gebruiken. Platte video's zijn makkelijker te vinden en te maken, dus handig voor demo's. Vastgelegd in
`requirements.docx` als FR-19 (CMS) en FR-10-VR (Quest).

Het CMS-deel is gebouwd in CMS-spec 012 (`specs/012-flat-video-mode`, 2026-11-30); de API geeft
`videoMode` al mee. Besluiten, geen mix binnen één cursus:

- Het CMS bepaalt het type zelf bij het uploaden: beeld zoals je het ziet precies twee keer zo breed als
  hoog = 360°, anders plat. Het type ligt daarna vast. Geaccepteerd risico: een platte video van precies
  2:1 wordt als 360° gezien.
- Een cursus is helemaal 360° of helemaal plat. Het type volgt de video's die er nu in zitten; haal je de
  laatste video weg, dan past weer elk type. Een nieuwe versie van een cursus mag dus van type wisselen;
  een gepubliceerde versie houdt haar type.
- Het API-contract (CMS `specs/007-quest-api/contracts/quest-api.md`) heeft per cursus
  `"videoMode": "360" | "flat"` in `GET /courses` en `GET /courses/:id`: het type van de live (of gekozen)
  versie. Geen veld per video. Ontbreekt het veld, dan geldt 360°.
- Er zijn nog geen Quests in gebruik buiten het projectteam; er komen in het CMS geen maatregelen voor
  oude apps.

Voor de Quest-spec (CMS-spec 012, research R14):

- Speel een platte cursus af op een scherm in de ruimte in plaats van op de skybox (`Video360Skybox` in
  `CoursePlayer`).
- Telefoonvideo's kunnen een rotatiekenmerk hebben (rechtop gefilmd, liggend opgeslagen) en platte video's
  kunnen niet-vierkante beeldpunten hebben: toon het beeld zoals het bedoeld is. Het CMS geeft geen
  afmetingen door; de speler kan ze zelf lezen.
- Een update van een gedownloade cursus kan een ander type hebben dan de gedownloade versie: lees
  `videoMode` per versie.
- Thumbnails van platte video's zijn in het CMS 2:1 met donkere balken; de cursusafbeelding verandert dus
  niet van vorm.

## Nieuwe versie beschikbaar tonen

Een gedownloade cursus blijft op de oude versie staan (zo bedoeld in spec 003), maar er staat nergens dat
er een nieuwere versie is. Dit zijn FR-06-VR ("Update beschikbaar") en FR-07-VR (zelf bijwerken; de oude
versie blijft speelbaar tot de nieuwe binnen is). Dit komt na "Platte video's (pancake mode)" (wens van de stakeholder, 2026-11-30); het item
gaat weg als die spec begint. Er is al op voorbereid: de opslag per cursus en versie (spec 003 FR-007), en
"Mijn cursussen" speelt de hoogste complete versie (spec 004). Bevestigd in de Quest-test van CMS-spec 010
(2026-11-27): een overgenomen cursus die naar een nieuwe versie overstapt, toont op de Quest geen update;
alleen na het verwijderen van de oude versie kwam de nieuwe binnen.

## Quest helemaal leegmaken

Besluit bij spec 005 (ontkoppelen) (2026-11-30): ontkoppelen met "cursussen verwijderen" haalt alleen de cursussen van de
huidige organisatie weg. Cursussen van eerdere organisaties en onleesbare cursussen (spec 003 FR-038, spec 004
research R4) blijven verborgen staan en houden ruimte bezet. Een toekomstige spec maakt het mogelijk de Quest
helemaal leeg te maken, met de vrij te maken ruimte erbij. Let op constitutie III: nooit automatisch weggooien.

## Aangepaste kopie herkennen (spec 011 van het CMS)

Past een organisatie in het CMS een overgenomen cursus aan, dan krijgt zij een eigen kopie met een nieuw
cursusnummer. De Quest ziet nu een nieuwe cursus en de oude als "niet meer in het CMS". Wens: de Quest
herkent dat de nieuwe cursus de oude vervangt. Vraagt een afgesproken wijziging van het API-contract
(zie in de CMS-repo `docs/backlog.md`, "Koppeling tussen oude en nieuwe cursus op de Quest na aanpassen").

Quest-test van 2026-11-27: na "Aanpassen" staan beide op de Quest. De oude "Redden" toont versie 2 en de
grootte, de kopie is bijna gelijk maar versie 1. Niet te zien wat het verschil is: geen eigenaar, geen
"gebaseerd op", geen aanduiding dat de oude niet meer in het CMS staat die opvalt. Wens: per cursus de
eigenaar (of "eigen"/"overgenomen"/"aangepast") tonen en de oude duidelijk als vervangen markeren.

## Koppelen met een QR-code (passthrough)

Wens van 2026-11-30: de lange koppelcode intypen in VR is omslachtig. Voorstel: in het CMS staat bij
"Quest koppelen" naast de koppelcode een QR-code; op de Quest scan je die met de camera (passthrough) en
de app koppelt. De QR-code bevat alleen de bestaande koppelcode, dus het API-contract (CMS spec 007)
verandert niet; het CMS moet wel de QR-code tonen (CMS-backlog "QR-code bij Quest koppelen").

Voorwaarde: **beide manieren blijven werken**. Het camerabeeld lezen kan alleen op Quest 3 en 3S met een
recente Horizon OS (Meta Passthrough Camera API) en na toestemming van de gebruiker voor de camera. Op een
Quest 2 (of zonder toestemming, of als scannen niet lukt) koppel je zoals nu met de koppelcode. Uitzoeken:
de exacte eisen van de Passthrough Camera API (Quest-modellen, OS-versie, permissie), een bibliotheek voor
QR (bijv. ZXing), en hoe scannen bij slecht licht gaat. Past na spec 005 (ontkoppelen); het koppelscherm
houdt daar ruimte voor (spec 005 FR-014).

## Melding als een download klaar is

Editortest spec 003 (E10): een download loopt door als je het cursussenscherm sluit of een cursus speelt,
maar je krijgt geen melding als hij klaar is. Sinds spec 004 verschijnt de cursus wel vanzelf onder "Mijn
cursussen". Een duidelijke melding is er nog niet (bijv. een pop-up of een regel in het menu: "Cursus X is
gedownload"), ook niet als het cursussenscherm dicht is.

## Commandline-build en CI

Het build profile "Meta Quest" bestaat (sinds 2026-11-25). Wat nog ontbreekt: een build vanaf de commandline
voor de Quest, en de EditMode-tests in GitHub Actions (zoals bij het CMS).

## Cursussen aan elkaar koppelen (eerst CMS)

Na een cursus door kunnen naar een volgende cursus, bijvoorbeeld een cursus in twee delen. Nu stopt een
cursus altijd op het stopscherm. Vraagt eerst een CMS-spec en een uitbreiding van het API-contract
(constitutie II: het contract wordt niet eenzijdig gewijzigd). Het stopscherm heeft er al een vrije plek voor
(`CourseEndView.ExtraContentContainer`).

## Reflectievraag op het stopscherm (eerst CMS)

Het prototype had per scenario een open reflectievraag aan het eind. Het CMS kent die niet. Ook hier eerst
een CMS-spec en een contractuitbreiding; de app toont hem daarna op het stopscherm.

## UI verbeteren

De UI is in spec 001 hergebruikt van het prototype en werkt, maar moet nog verbeterd worden. Nieuwe prefabs
alleen met toestemming van het team.

- **Menu**: de cursuslijst ("Mijn cursussen", `AnswerButton`-knoppen op de plek van de oude startknop) en
  het serverlabel. (Lege-menutekst: spec 005.)
- **Cursussenscherm** (spec 003, E8): de kaart met voortgangsbalk en de knoppen "Pauzeren"/"Annuleren"
  werkt, maar de opmaak moet beter (`CourseCard.prefab`).
- **Stopscherm**: de oude reflectietekst is verborgen.
- **Vraag- en feedbackschermen**: de timer in `QuestionUI` wordt niet gebruikt.

## Plek van de knop "Ontkoppelen"

Quest-test spec 005 (2026-11-30): de knop "Ontkoppelen" staat op een slechte plek. Hij wordt in code onderaan
het hoofdmenu gezet (`MainMenuController.CreateUnlinkButton`, uit het `AnswerButton`-prefab), zonder scène- of
prefabwijziging. Een betere plek kiezen, bijvoorbeeld bij het serverlabel of de organisatienaam, of als vaste
plek in `MainMenu.unity`; samen met het team bepalen. Hetzelfde geldt voor het venster van spec 005
(`ConfirmDialogView`) als dat ook niet goed oogt.

## Koppelen voelt traag

Quest-test spec 005 (2026-11-30): na een gelukte koppeling staat "Gekoppeld aan {organisatie}" er nog even
voordat het menu verschijnt. Dat voelt te lang. Het wachten is `linkedMessageSeconds` in `LinkPanelController`
(2 seconden, ook zo ingesteld in `LinkCodePanel.prefab`). Korter maken (bijv. 0,5 s) of meteen naar het menu
gaan en de organisatienaam daar laten zien (die staat er al, spec 002 FR-007).

## UI volgt het hoofd te snel

De schermen in `MainMenu` en `CoursePlayer` volgen de blik van de gebruiker met het XRI-component
`LazyFollow`. Dat werkt nu niet goed: de UI beweegt te snel mee, wat onrustig is. Uitzoeken welke
instellingen (vertraging, drempel voor afstand en hoek, snelheid) prettig zijn, of dat de UI pas meebeweegt
als hij buiten beeld raakt. Testen op een echte Quest; in de editor met simulatie voelt het anders.

## Alle teksten in VR nalopen

Editortest spec 003 (E20): de meldingen staan nu goed en leesbaar, maar de woorden zelf moeten nog eens
worden nagelopen. Alle teksten in `MenuTexts` (sinds spec 004 ook die van de speler) samen met het team
checken op eenvoudig Nederlands, toon en lengte.
