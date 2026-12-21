# Backlog

Uitgestelde wensen voor de Quest-app. Een item hier is nog geen afspraak; het gaat via de Spec Kit-flow
zodra het wordt opgepakt.

Dit bestand staat ook in de CMS-repository als `docs/backlog-quest-app.md`. Werk bij elke wijziging
beide bij (constitutie 1.2.0, Ontwikkelworkflow).

## Handmatige tests die nog openstaan

De code van deze specs is gebouwd en de EditMode-tests zijn groen, maar de test met de hand (in de editor
en/of op een echte Quest) is nog niet gedaan. Zet de uitkomst (datum, Quest-model, build, geslaagd of niet)
in de `tasks.md` van de spec en haal de regel hier weg.

| Spec | Taak | Wat | Waar |
| --- | --- | --- | --- |
| 002 koppelen en lijst | T060 | Quickstart Q1–Q8 met Logcat; SC-001 (koppelen < 2 min), SC-002 (lijst < 5 s); werkt de pin op Android | Quest |
| 003 downloaden | T091 | Quickstart §3 Q1–Q7, met meting NFR-02 (grootte, duur, MB/s) | Quest, samen met 004 T040 |
| 004 spelen | T040 | Quickstart §3: eerst 003-Q1–Q7, dan P1–P7; APK-grootte, starttijd, soepel afspelen tijdens downloaden | Quest, draaiboek `docs/quest-testsessie.md` (Quest-app-repo) |
| 006 platte video's | T044 | Na de fix: S3 en S5 opnieuw (vraag zit vast aan het scherm, beweegt mee bij verplaatsen, volgt de blik niet) en S8 (360° volgt de blik nog) | editor en Quest |
| 009 feedback en speler | T025, T039, T041, T045 | Quickstart §2–§4 met oude en nieuwe UI; geluiden keuren; test met 3 cursisten (SC-001) | editor en Quest |
| 007 bijwerken | T052 | Na de fix: U2 (icoontje donker en goed zichtbaar) en U3 (offline-melding onderaan); ook "Cursussen ophalen…" en een downloadmelding staan op dezelfde plek | editor |
| 007 bijwerken | T034, T037, T041 | Quickstart U6–U8, U10, U13 (T034), U9 (T037), U11 en U11b (T041); U1–U5 geslaagd op 2026-12-01 | editor |
| 007 bijwerken | T048 | Quickstart U6–U13, nadruk op U6, U7 (verbinding weg, spelen tijdens bijwerken) en U10 (360° → plat) | Quest |
| 008 QR-koppelen | T028, T032, T035, T037 | Quickstart §3 met *LifeGuard → Simulate QR scan…* (geldige code, URL, `LIFEGUARDVR:ABC`, lege tekst 20 s → tip, server uit, onbekende code, "Terug", "Code intypen"); knop uit + uitleg zonder ontwikkelhulp | editor |
| 008 QR-koppelen | T052 | **Gepland 2026-12-03 (Guus)**: na de feedback van de eerste Quest-test. Volledige EditMode-run in Unity; op de Quest 3: tijdens het scannen alleen passthrough, zoeker en vak (geen vloer, geen panelen), het voelt niet meer te snel (1,5 s wachten, "QR-code gevonden" ± 1 s), "Terug" zet alles terug; afstand en grootte van de zoeker afstellen | editor en Quest 3 |
| 008 QR-koppelen | T029, T032, T035, T037, T042 | Quickstart §4 Q1–Q15: knop, toestemming weigeren/geven, koppelen met de CMS-QR-code, URL-QR-code, tip, bril afzetten, geen wifi, oude code, relink; SC-001 10× op 30/45/60 cm (ook gedimd scherm), APK-grootte; plek van het scanvenster afstellen | Quest 3 (+ Quest 2: knop uit) |

### Quickstart spec 007 (bijwerken naar een nieuwe versie)

Bron: `specs/007-course-update/quickstart.md` in de Quest-app-repo; regels U1–U15 in `specs/007-course-update/contracts/update-rules.md`. Noteer de uitkomst bij T034, T037, T041 en T048 in `specs/007-course-update/tasks.md`. U1–U5 zijn op
2026-12-01 geslaagd. Gebruik voor de rest een **grote** cursus (video's van honderden MB): met kleine video's is de
download klaar voordat je kunt pauzeren of de verbinding kunt weghalen. Bij U6 staat A al op versie 1 met de
update naar versie 2 beschikbaar (zoals na U1).

Voorbereiding:

1. EditMode-tests groen, met Unity gesloten (opdracht in CLAUDE.md): exitcode 0.
2. Lokaal CMS (CMS-repo `Development`) en *LifeGuard → Create local server settings* met het netwerk-IP
   (Quest) of `localhost` (editor), plus de vingerafdruk van het dev-certificaat.
3. In het CMS drie cursussen, elk gepubliceerd als **versie 1**:
   - **A**: video's A1 en A2 (360°).
   - **B**: video's A2 en B1 (360°), zodat A2 gedeeld is.
   - **C**: één kleine video (360°), voor het wisselen naar plat.
4. Op de bril (of in de editor) A, B en C downloaden. Noteer met *LifeGuard → Open data folder* (editor)
   of `adb shell ls -lR /storage/emulated/0/Android/data/com.NRZ.LifeGuardVRDEV/files` (Quest) welke
   video's er staan.


| # | Stappen | Verwacht |
| --- | --- | --- |
| U6 | Laat het bijwerken klaar komen terwijl A (versie 1) nog speelt; daarna terug naar het menu | Cursus loopt door zonder onderbreking. Terug in het menu: A speelt versie 2; in de datamap is `courses/<A>/v1` weg, A1 weg, A2 en A3 staan er (A2 ook voor B) |
| U7 | Publiceer A versie 3. Bijwerken → Ja, na een paar seconden wifi uit (of Pauzeren) | Oude versie (2) blijft speelbaar, status "Update beschikbaar", melding "…Kies Bijwerken om verder te gaan." Wifi aan, Bijwerken: gaat **direct** verder zonder vraag |
| U8 | Publiceer B versie 2. Bijwerken → Ja → Annuleren | B versie 1 blijft en speelt; alleen wat voor versie 2 binnenkwam en nergens anders gebruikt wordt is weg |
| U9 | *LifeGuard → Simulate low storage* (editor); C: publiceer versie 2, Bijwerken | "Er is niet genoeg ruimte op de bril. Nodig: … MB. Verwijder eerst een andere cursus."; niets gedownload, C versie 1 speelt |
| U10 | C versie 2 publiceren als **plat** (CMS-spec 012), bijwerken | Kaart toont vóór het bijwerken "360° → Plat"; tot het einde speelt C als 360°, daarna plat op het scherm |
| U11 | Onpubliceer B in het CMS, cursussenscherm met internet | B: "Gedownload", "Niet meer beschikbaar", alleen Verwijderen; speelt nog. Offline: geen "Niet meer beschikbaar" |
| U11b | Publiceer C versie 2, Bijwerken → Ja, na een paar seconden Pauzeren; onpubliceer C in het CMS; cursussenscherm met internet; kies Annuleren | Vóór Annuleren: "Gedownload", "Niet meer beschikbaar", knoppen Annuleren en Verwijderen. Daarna: `courses/<C>/v2` en de nieuwe video weg, C versie 1 speelt |
| U12 | Overgenomen cursus (CMS-spec 010): organisatie kiest "Nieuwe versie gebruiken" | Op de bril "Update beschikbaar", bijwerken werkt zoals bij U4–U6 (SC-007) |
| U13 | Bijwerken → Ja, bril uit vlak voordat de update klaar is; ook: klaar, dan meteen de app sluiten | Bij de volgende start: zonder complete nieuwe versie speelt de oude; met complete nieuwe speelt de nieuwe en is de oude opgeruimd |

In de editor: U6–U11b en U13 (U12 als er een tweede organisatie in het lokale CMS is). Op de Quest: alles,
met nadruk op U5–U7 (verbinding wegvallen, spelen tijdens bijwerken) en U10.

## Projectnaam van Yonder naar NRZ

Afgesproken 2026-12-21: de app heet niet meer "Yonder Futureslab VR Lifeguard" maar "NRZ Lifeguard vr" (bedrijf
"Nationale raad zwemveiligheid"). Nieuwe documentatie en code gebruiken de NRZ-naam, niet "Yonder" of "Futureslab".

Gedaan op 2026-12-21 (nog niet gecommit):
- Product Name en Company Name in Player Settings; app-ID `com.NRZ.LifeGuardVRDEV` (daarvoor `com.Futureslab.LifeGuardVRDEV`).
- Twee build-profielen: *Meta Quest DEV* (`com.NRZ.LifeGuardVRDEV`, Development Build) en *Meta Quest Stable*
  (`com.NRZ.LifeGuardVR`, release). Elk heeft eigen Player Settings: wijzigingen daar in beide doen.
- Java-pakket `com.nrz.lifeguard` (`HeadsetQrCamera.java`, `AndroidHeadsetCamera.JavaClass`).
- `adb`-commando's in CLAUDE.md, AGENTS.md, `ForgetQuestLinkMenu`, `docs/quest-testsessie.md` en deze backlog.

Nog te doen:
- **Testen** (Unity gesloten): alle EditMode-tests. Op de Quest 3 met beide profielen: de naam in de app-lijst, de
  QR-camera (test het nieuwe Java-pakket), koppelen en downloaden. Daarna de oude app (`com.Futureslab.LifeGuardVRDEV`)
  van de bril halen; die heeft eigen koppeling en cursussen.
- **Serveradres** `yonder.lifeguardvr.nl` (`ServerSettings`, tests, docs): is van het CMS en de VPS; alleen wijzigen als
  het CMS-team het domein verhuist (dan ook de QR-codes en de klassikale join-URL).
- **Repo en map** "Yonder Futureslab VR Lifeguard" (GitHub, Unity-projectnaam, pad in CLAUDE.md): later, met het team;
  een andere map betekent ook nieuwe paden in CLAUDE.md van beide repo's. Ook `metroPackageName`/`projectName` in
  Player Settings (alleen Windows Store, niet voor de Quest).
- **Documentatie**: `docs/` en de nog open specs nalopen op "Yonder"/"Futureslab"; afgeronde specs (001–014) houden de
  oude naam als geschiedenis.

## Platte video's zien er korrelig uit

Handmatige test spec 006 (2026-12-01): met de telefoon opgenomen 4K-video's zien er op de bril "crunchy" uit.
Het CMS hercodeert niets (CMS-spec 002: het bestand komt zoals geüpload op de Quest), dus de oorzaak zit in het
bestand of in de app. Twee kandidaten:

- **Het bestand**: de video's zijn via WhatsApp verstuurd. WhatsApp comprimeert video's sterk (lagere resolutie en
  bitrate, ook bij "HD"). Controle: `ffprobe` op het bestand dat in het CMS staat (resolutie, bitrate); dezelfde
  opname via USB-kabel of cloudopslag (origineel bestand) uploaden en vergelijken.
- **De app**: een plat scherm van 2,6 m op 2,5 m beslaat op de Quest maar zo'n 1000–1500 beeldpunten in de breedte.
  Een 4K-beeld (3840 breed) wordt dan sterk verkleind; zonder mipmaps (de `VideoPlayer` geeft in `APIOnly` een
  texture zonder mipmaps) geeft dat flikkerende, korrelige randen. Controle: dezelfde clip als 1080p en als 4K naast
  elkaar in een platte cursus. Ziet 1080p er rustiger uit dan 4K, dan ligt het aan het verkleinen en helpt
  renderen naar een render texture met mipmaps (of een beperking op 1080p/1440p bij het uploaden).

Testmateriaal zonder telefoon: een 4K-schermopname met hoge bitrate (bijv. OBS, 3840×2160, 40–60 Mbit/s,
H.264) met fijne tekst en scherpe lijnen; daar zie je aliasing het best. Pas iets aan na de uitkomst van deze
twee controles.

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

**Gebouwd in spec 008 (2026-12-02)**, `specs/008-quest-link-qr-scan/`. Op het koppelscherm staat de knop
**QR-code scannen**: toestemming voor de camera van de bril, passthrough aan, een scanvenster laag in beeld, en
bij een geldige QR-code "QR-code gevonden" en koppelen via `POST /link`. Zonder Meta XR SDK: de camera via
Android Camera2 (`HeadsetQrCamera.java`), QR lezen met ZXing.Net. Op een Quest 2 (of te oude Horizon OS) staat
de knop uit met uitleg; intypen blijft altijd werken. De proef op een Quest 3 (2026-12-02) las de CMS-QR-code
binnen een halve seconde.

Eerste Quest-test (2026-12-02): koppelen werkt. Feedback verwerkt (spec 008, Phase 9): tijdens het scannen
alleen passthrough met een zoeker in het midden (hoeken, scanlijn, groen vinkje) en een klein vak met "Terug";
vloer en panelen verborgen; QR-codes pas na 1,5 s; "QR-code gevonden" minstens 1 s. Guus test dit op
2026-12-03 (T052). Daarna nog open: de overige tests met de hand (tabel hierboven) en de meting SC-001.

Afgesproken met het CMS (CMS spec 013, 2026-12-02; zie in de CMS-repo
`specs/013-quest-link-qr-code/contracts/qr-content.md`):
- De QR-code bevat precies `LIFEGUARDVR:` + de koppelcode van 8 tekens (bijv. `LIFEGUARDVR:QZ7K2M9X`). De
  app accepteert alleen dit formaat, negeert andere QR-codes en stuurt de 8 tekens naar `POST /link`.
- De knop heet **QR-code scannen**; zo staat hij in de uitleg in het CMS.
- Het CMS zegt niets over cameratoestemming: de app vraagt erom en legt zelf uit wat te doen als de
  gebruiker weigert.
- Het CMS toont de QR-code al (geen schakelaar). Als deze app-versie kan scannen, testen we samen of een
  Quest 3 hem van een laptopscherm op 30, 45 en 60 cm leest (CMS spec 013, SC-002).

Voor het CMS-team: CMS spec 013 gaat er in zijn aannames van uit dat een Quest die niet kan scannen "de knop
niet ziet". De app toont hem op zo'n bril wel, maar uitgeschakeld met de uitleg "Scannen kan alleen op een
Quest 3 of 3S. Heb je een Quest 3 of 3S? Werk de bril dan eerst bij." (spec 008, FR-002).

Bekend: ZXing.Net leest een QR-code betrouwbaar vanaf ongeveer 80 grijswaarden contrast; bij een sterk
gedimd scherm (± 50) vaak niet. Meten bij SC-001 (gedimd scherm); haalt het de eis niet, dan ZXingCpp
voorstellen aan het team.

## Melding als een download klaar is

Een download loopt door als je het cursussenscherm sluit of een cursus speelt, en de cursus verschijnt
vanzelf onder "Mijn cursussen", maar er komt geen melding als hij klaar is. Wens: een pop-up of een regel in
het menu ("Cursus X is gedownload"), ook als het cursussenscherm dicht is.

## Requirements-document bijwerken met alle features

`docs/requirements.docx` (in de CMS-repo) beschrijft alleen FR-01-VR t/m FR-09-VR en de NFR's. Alles wat sindsdien
als spec is gebouwd moet er achteraf in, zodat het document weer overeenkomt met wat de app doet. Voor de
Quest-app o.a.: ontkoppelen en opslag opruimen (spec 005), platte video's en passthrough (spec 006), bijwerken
met "Bijwerken" en de offline-melding (spec 007) en koppelen met een QR-code (spec 008); voor het CMS de eigen
specs na 007 (bijv. thumbnails, QR-code bij "Quest koppelen"). Per feature: ID, korte beschrijving, MoSCoW, en
naar welke spec hij verwijst. Wie het document beheert en in welk formaat het blijft (docx), afstemmen met het
team.

## Commandline-build en CI

Een build vanaf de commandline voor de Quest, en de EditMode-tests in GitHub Actions (zoals bij het CMS).

## Cursussen aan elkaar koppelen (eerst CMS)

Na een cursus door kunnen naar een volgende cursus, bijvoorbeeld een cursus in twee delen. Nu stopt een
cursus altijd op het stopscherm. Vraagt eerst een CMS-spec en een uitbreiding van het API-contract
(constitutie II: het contract wordt niet eenzijdig gewijzigd). Het stopscherm heeft er al een vrije plek voor
(`CourseEndView.ExtraContentContainer`).

## Reflectievraag op het stopscherm (eerst CMS)

Het prototype had per scenario een open reflectievraag aan het eind. Het CMS kent die niet. Ook hier eerst
een CMS-spec en een contractuitbreiding; de app toont hem daarna op het stopscherm.

## Feedback per antwoord (eerst CMS)

Wens van 2026-12-10: elk antwoord krijgt een eigen feedbackregel, in plaats van één feedbacktekst per vraag
(zie de CMS-backlog, "Feedback per antwoord in plaats van per vraag"). Eerst een CMS-spec en een uitbreiding
van het API-contract (`answers[].feedback`); constitutie II: het contract wordt niet eenzijdig gewijzigd.

- **In de app**: het feedbackpaneel (spec 009, oude en nieuwe UI) toont de feedback van het gekozen antwoord;
  heeft dat antwoord geen feedback, dan de feedback van de vraag (oudere cursussen) of niets.
- **Score**: "Wat je fout had" kan per fout de feedback van het gekozen antwoord tonen.
- **Klassikale les (spec 011)**: na het stemmen de feedback van het antwoord dat de speler kiest.

## Tekstonderdeel: uitleg met "Door" (eerst CMS)

Wens van 2026-12-02: naast video- en vraagonderdelen een derde soort onderdeel, een tekstblok. Geen vraag, alleen
tekst of uitleg, met onderaan een knop "Door" naar het volgende onderdeel, of "Einde" als het het laatste onderdeel
is (`nextStepId: null`). Zo kan een cursus bijvoorbeeld beginnen met uitleg of tussen video's een toelichting geven.

- **Eerst het CMS**: een nieuw soort onderdeel in de cursuseditor en een uitbreiding van het API-contract (CMS-spec
  007, `steps[].type`, bijv. `"text"` met de tekst en één `nextStepId`). Constitutie II: het contract wordt niet
  eenzijdig gewijzigd.
- **Let op de volgorde**: de app keurt nu een onbekend soort onderdeel af (`CourseValidator`, fout
  `unknown_step_type`), waardoor de hele cursus niet te downloaden is. Een Quest met een oudere app kan een cursus
  met een tekstonderdeel dus niet downloaden. Afspreken met het CMS: eerst de app bijwerken, of het CMS levert
  zo'n cursus alleen aan apps die het soort kennen.
- **In de app**: tekst tonen op het vragenpaneel (ook in een platte cursus voor het scherm, spec 006), knop "Door"
  of "Einde"; achtergrond zoals bij een vraag. Hergebruik de bestaande UI-prefabs.

## Redesign: alle schermen in één stijl

Besluit bij `/speckit-clarify` van spec 009 (2026-12-03): spec 009 doet alleen de flow en werking van de speler
(feedback op antwoorden, robuustere speler). Het visuele deel, voorheen User Story 3 van spec 009, komt later in
een eigen spec, op basis van de schetsen van Guus:

- **Eén stijl** voor alle schermen (koppelen, QR-scannen, hoofdmenu, Mijn cursussen, cursussenscherm, vraag,
  feedback, foutmelding, stopvraag, stopscherm): dezelfde kleuren per betekenis, lettergroottes per soort tekst,
  knopvorm en ruimtes, via de bestaande prefabs.
- **Stijlgids** in `docs/`, zodat nieuwe schermen dezelfde stijl krijgen.
- **Knoppen die reageren**: oplichten onder straal of hand, klikgeluid en lichte trilling; uitgeschakelde knoppen
  duidelijk anders en zonder reactie.
- **Leesbaarheid**: kleinste lettergrootte en afstand van de schermen vastleggen; tekst valt nooit buiten het
  scherm.
- De losse punten hieronder: "UI verbeteren", "Plek van de knop Ontkoppelen", "Koppelen voelt traag" en "UI volgt
  het hoofd te snel".

Spec 009 bouwt de panelen van vraag, feedback, foutmelding en stopscherm al in de opbouw van de schetsen
(`specs/009-course-player-polish/sketches/`), met voorlopige kleuren, en een instelling om tussen oude en nieuwe UI
te wisselen. De redesign maakt die af en haalt daarna de oude UI en de schakelaar weg.

## Pauzemenu tijdens een cursus

Besluit bij de schetsen van spec 009 (2026-12-03; schets 4 in `specs/009-course-player-polish/sketches/`): stoppen
midden in een cursus hoort in een pauzemenu dat nog niet bestaat. Daarom uit spec 009 gehaald (voorheen FR-013 en
FR-014):

- Een knop (of controllerknop) die de cursus pauzeert en het pauzemenu opent: titel "Pauze", knoppen "Doorgaan" en
  "Stoppen".
- "Stoppen" vraagt bevestiging en gaat dan naar het hoofdmenu; de gedownloade cursus blijft staan.
- Video pauzeert zolang het menu open is; "Doorgaan" gaat verder waar de cursist was.
- Aandachtspunt: wat er gebeurt met een video die afloopt of stukgaat terwijl het menu open is (de speler in
  `Domain/Playing` van spec 009 kent dat al: zo'n gebeurtenis wordt toegepast na "Doorgaan").

## UI verbeteren

De UI is in spec 001 hergebruikt van het prototype en werkt, maar moet nog verbeterd worden. Nieuwe prefabs
alleen met toestemming van het team.

- **Menu**: de cursuslijst ("Mijn cursussen", `AnswerButton`-knoppen op de plek van de oude startknop) en
  het serverlabel.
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

## Knop "Verder" te klein (spec 009)

Test 2026-12-03: de knop "Verder" in het feedbackpaneel (nieuwe UI, `SketchPlayerUi`) is te klein; een gebruiker
dacht dat hij niet werkte. Groter maken (breedte, hoogte, grotere tekst) en duidelijk laten reageren op straal en
klik. Geldt ook voor de andere knoppen onderin de panelen ("Overslaan", "Terug naar menu"). De maten staan in
`SketchPlayerUi.PlaceBottomButton`. Hoort bij de redesign, maar kan eerder als kleine fix.

## Alle teksten in VR nalopen

Editortest spec 003 (E20): de meldingen staan nu goed en leesbaar, maar de woorden zelf moeten nog eens
worden nagelopen. Alle teksten in `MenuTexts` (sinds spec 004 ook die van de speler) samen met het team
checken op eenvoudig Nederlands, toon en lengte.

## Klassikale les (FR-11-VR)

Het CMS kan een klassikale les hosten (spec 017 van het CMS): één leerling speelt in de bril, de klas
stemt met de telefoon mee. De endpoints staan als **voorstel** in
`specs/017-classroom-session/contracts/quest-api-classroom.md` van het CMS; ze komen pas in
`specs/007-quest-api/contracts/quest-api.md` als de app ze bevestigt. Gedrag van de app:

1. "Klassikaal spelen" → `POST /class-sessions` → sessiecode tonen in VR, long-pollen tot `started`.
2. Bij een vraag: `POST .../questions`, antwoordknoppen uit, long-pollen tot `phase` = `closed`,
   percentages tonen, antwoordknoppen aan.
3. Keuze → `POST .../player-answer`, cursus volgt de keuze.
4. Einde of stoppen → `DELETE`.
5. Bij `410`, netwerkfout of time-out (> 5 s zonder antwoord op een niet-long-poll-verzoek): stoppen
   met klassikaal en gewoon verder spelen.

## QR-code om mee te doen ook in VR (klassikale les, spec 011)

**Gebouwd 2026-12-09** (Quest-app spec 011, nog niet gecommit): kleine QR-code rechtsonder in beeld, vast aan de
camera, met het adres dat de app zelf opbouwt. Nog te doen: testen op de Quest (ook via casten) en het adres
afstemmen met het CMS (`specs/011-classroom-session/cms-afstemming.md` in de Quest-app-repo).

Wens van het team (2026-12-09). Een klas heeft meestal maar één scherm. Wordt de bril daarop gecast, dan
ziet de klas het schoolscherm met de QR-code niet meer. En zodra de les begint, toont het schoolscherm de
vragen in plaats van de QR-code. Wie te laat is, kan dan niet meer meedoen.

Wens: de bril toont ook de QR-code om mee te doen (`https://<host>/join/<code>`, zoals op het schoolscherm,
CMS spec 017 `contracts/ui.md`), met de sessiecode en het webadres eronder:

- in de wachtruimte, naast of onder de sessiecode (die staat er nu alleen als tekst);
- tijdens de les klein in een hoek, of even tussen twee vragen, zodat laatkomers via het gecaste beeld
  kunnen instappen.

Eerst afstemmen met het CMS: de Quest-API geeft nu alleen `code`, geen `joinUrl` (die staat alleen in de
docenten-API). Of het contract krijgt `joinUrl`, of het contract legt vast dat de app hem zelf opbouwt uit
het serveradres en de code. Voor het tekenen van de QR-code zit ZXing.Net al in de app (spec 008).

## Automatisch bouwen en uploaden naar Meta (CI/CD)

Stand 2026-12-21: de Stable-build gaat met de hand naar het kanaal ALPHA in het Meta Horizon-dashboard. Upload met
`tools/upload-to-meta.ps1`; het team staat in ALPHA en de app staat via de bibliotheek op de Quest. Stappenplan in
`docs/meta-uitrol.md` (Quest-app-repo), fase 3.

Wens: een GitHub Actions-workflow (handmatig starten, of bij een tag `v*` op `main`) die:

1. de EditMode-tests draait (rood = geen upload);
2. de Bundle Version Code zelf ophoogt (`run_number` + vaste offset);
3. bouwt met het profiel *Meta Quest Stable* en ondertekent met de release-keystore uit GitHub-secrets;
4. uploadt naar ALPHA met `tools/upload-to-meta.ps1` (`META_APP_ID`/`META_APP_SECRET` als secrets);
5. de APK als artifact bewaart.

Open keuze: een self-hosted runner op een team-pc (Unity 6000.5.10f1 en de licentie staan er al; voorkeur) of een
GitHub-runner met GameCI (Unity-licentie in CI, controleren of er een image voor 6000.5.10f1 is).
