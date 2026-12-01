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
| 006 platte video's | T003 | Testvideo's maken en een platte en een 360°-cursus publiceren in het lokale CMS (zie hieronder) | pc |
| 006 platte video's | T017, T025, T031, T033 | Quickstart S3, S5, S8 (T017), S4 (T025, uitkomst in research R3/R4), S1–S2 (T031), S7 (T033) | editor |
| 006 platte video's | T042 | Quickstart S1–S8; rotatie/PAR van de Quest-decoder en passthrough in research noteren | Quest |
| 007 bijwerken | T002 | Testcursussen A, B en C (versie 1) in het lokale CMS, zie quickstart spec 007 | pc |
| 007 bijwerken | T021, T034, T037, T041 | Quickstart U1–U3 (T021), U4–U8, U10, U13 (T034), U9 (T037), U11 en U11b (T041) | editor |
| 007 bijwerken | T048 | Quickstart U1–U13, nadruk op U5–U7 (verbinding weg, spelen tijdens bijwerken) en U10 (360° → plat) | Quest |

### Quickstart spec 006 (platte video's)

Bron: `specs/006-flat-video-playback/quickstart.md` in de Quest-app-repo.

Voorbereiding:

1. Lokaal CMS (CMS-repo, met spec 012) en *LifeGuard → Create local server settings*.
2. Testvideo's (niet in git): `flat-16x9.mp4`, `flat-9x16.mp4`, `flat-rotated90.mp4` (telefoon rechtop,
   liggend opgeslagen met rotatiekenmerk), `flat-anamorphic.mp4` (niet-vierkante beeldpunten), elk met een
   cirkel in beeld. Maken met bv. ffmpeg (`-metadata:s:v rotate=90`, `-vf setsar=4/3`).
3. In het CMS: platte cursus met die vier video's en een vraag ertussen; publiceren. Ook een 360°-cursus.
4. EditMode-tests groen (opdracht in CLAUDE.md).

| # | Stappen | Verwacht |
| --- | --- | --- |
| S1 | Cursuslijst openen | "Plat" bij de platte, "360°" bij de 360°-cursus |
| S2 | Een cursus die vóór deze build gedownload is starten | Speelt als 360°, label "360°" (SC-003) |
| S3 | Platte cursus downloaden, wifi uit, starten | Scherm voor je, geen 360°-beeld; vraag vóór het scherm (US1, SC-001) |
| S4 | Vier testvideo's bekijken | Alles rechtop, cirkels rond (SC-002); rotatie niet dubbel toegepast |
| S5 | Scherm vastpakken, verplaatsen, met twee handen schalen | Beweegt, vraag beweegt mee, grenzen werken |
| S6 | Wisselen Donker ↔ Echte ruimte onder het scherm, terug naar menu, app herstarten, nieuwe platte cursus; daarna wisselen via de instelling in het hoofdmenu | Keuze blijft; menu en knop tonen steeds dezelfde keuze (SC-006) |
| S7 | Versie 1 (360°) gedownload, versie 2 plat gepubliceerd | Lijst "Plat", "Mijn cursussen" "360°", speelt 360°; na download v2: plat (US4) |
| S8 | 360°-cursus spelen | Ongewijzigd t.o.v. spec 004 |

In de editor: S1–S5 en S8 (passthrough-knop verborgen). S4 en S6 alleen echt geldig op de Quest.

### Quickstart spec 007 (bijwerken naar een nieuwe versie)

Bron: `specs/007-course-update/quickstart.md` in de Quest-app-repo; regels U1–U15 in `specs/007-course-update/contracts/update-rules.md`. Noteer de uitkomst bij T021, T034, T037, T041 en T048 in `specs/007-course-update/tasks.md`.

Voorbereiding:

1. EditMode-tests groen, met Unity gesloten (opdracht in CLAUDE.md): exitcode 0.
2. Lokaal CMS (CMS-repo `Development`) en *LifeGuard → Create local server settings* met het netwerk-IP
   (Quest) of `localhost` (editor), plus de vingerafdruk van het dev-certificaat.
3. In het CMS drie cursussen, elk gepubliceerd als **versie 1**:
   - **A**: video's A1 en A2 (360°).
   - **B**: video's A2 en B1 (360°), zodat A2 gedeeld is.
   - **C**: één kleine video (360°), voor het wisselen naar plat.
4. Op de bril (of in de editor) A, B en C downloaden. Noteer met *LifeGuard → Open data folder* (editor)
   of `adb shell ls -lR /storage/emulated/0/Android/data/com.Futureslab.LifeGuardVR/files` (Quest) welke
   video's er staan.


| # | Stappen | Verwacht |
| --- | --- | --- |
| U1 | Publiceer A versie 2 met A2 en een nieuwe video A3. Open het cursussenscherm met internet | A: "Update beschikbaar", "Versie 1 · … → Versie 2 · …", knoppen Bijwerken en Verwijderen. B en C: "Gedownload" |
| U2 | Ga naar het menu | Bij A een update-icoontje; Starten speelt versie 1 |
| U3 | Wifi of server uit, app herstarten, menu en cursussenscherm openen | A nog steeds "Update beschikbaar" en icoontje; Bijwerken niet te kiezen (FR-006) |
| U4 | Verbinding terug, A: Bijwerken → "Nee" | Eerst "Bezig met ophalen…", dan "Bijwerken naar versie 2? Nog te downloaden: … MB" (≈ grootte van A3, niet van A2). Na "Nee": niets veranderd in de datamap |
| U5 | A: Bijwerken → "Ja"; tijdens het bijwerken in het menu A starten | Kaart "Bezig met bijwerken" met voortgang; A speelt versie 1; alleen A3 wordt gedownload |
| U6 | Laat het bijwerken klaar komen terwijl A (versie 1) nog speelt; daarna terug naar het menu | Cursus loopt door zonder onderbreking. Terug in het menu: A speelt versie 2; in de datamap is `courses/<A>/v1` weg, A1 weg, A2 en A3 staan er (A2 ook voor B) |
| U7 | Publiceer A versie 3. Bijwerken → Ja, na een paar seconden wifi uit (of Pauzeren) | Oude versie (2) blijft speelbaar, status "Update beschikbaar", melding "…Kies Bijwerken om verder te gaan." Wifi aan, Bijwerken: gaat **direct** verder zonder vraag |
| U8 | Publiceer B versie 2. Bijwerken → Ja → Annuleren | B versie 1 blijft en speelt; alleen wat voor versie 2 binnenkwam en nergens anders gebruikt wordt is weg |
| U9 | *LifeGuard → Simulate low storage* (editor); C: publiceer versie 2, Bijwerken | "Er is niet genoeg ruimte op de bril. Nodig: … MB. Verwijder eerst een andere cursus."; niets gedownload, C versie 1 speelt |
| U10 | C versie 2 publiceren als **plat** (CMS-spec 012), bijwerken | Kaart toont vóór het bijwerken "360° → Plat"; tot het einde speelt C als 360°, daarna plat op het scherm |
| U11 | Onpubliceer B in het CMS, cursussenscherm met internet | B: "Gedownload", "Niet meer beschikbaar", alleen Verwijderen; speelt nog. Offline: geen "Niet meer beschikbaar" |
| U11b | Publiceer C versie 2, Bijwerken → Ja, na een paar seconden Pauzeren; onpubliceer C in het CMS; cursussenscherm met internet; kies Annuleren | Vóór Annuleren: "Gedownload", "Niet meer beschikbaar", knoppen Annuleren en Verwijderen. Daarna: `courses/<C>/v2` en de nieuwe video weg, C versie 1 speelt |
| U12 | Overgenomen cursus (CMS-spec 010): organisatie kiest "Nieuwe versie gebruiken" | Op de bril "Update beschikbaar", bijwerken werkt zoals bij U4–U6 (SC-007) |
| U13 | Bijwerken → Ja, bril uit vlak voordat de update klaar is; ook: klaar, dan meteen de app sluiten | Bij de volgende start: zonder complete nieuwe versie speelt de oude; met complete nieuwe speelt de nieuwe en is de oude opgeruimd |

In de editor: U1–U11b en U13 (U12 als er een tweede organisatie in het lokale CMS is). Op de Quest: alles,
met nadruk op U5–U7 (verbinding wegvallen, spelen tijdens bijwerken) en U10.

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
QR (bijv. ZXing), en hoe scannen bij slecht licht gaat. Het koppelscherm houdt er ruimte voor (spec 005
FR-014).

## Melding als een download klaar is

Een download loopt door als je het cursussenscherm sluit of een cursus speelt, en de cursus verschijnt
vanzelf onder "Mijn cursussen", maar er komt geen melding als hij klaar is. Wens: een pop-up of een regel in
het menu ("Cursus X is gedownload"), ook als het cursussenscherm dicht is.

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

## UI volgt het hoofd te snel

De schermen in `MainMenu` en `CoursePlayer` volgen de blik van de gebruiker met het XRI-component
`LazyFollow`. Dat werkt nu niet goed: de UI beweegt te snel mee, wat onrustig is. Uitzoeken welke
instellingen (vertraging, drempel voor afstand en hoek, snelheid) prettig zijn, of dat de UI pas meebeweegt
als hij buiten beeld raakt. Testen op een echte Quest; in de editor met simulatie voelt het anders.

## Alle teksten in VR nalopen

Editortest spec 003 (E20): de meldingen staan nu goed en leesbaar, maar de woorden zelf moeten nog eens
worden nagelopen. Alle teksten in `MenuTexts` (sinds spec 004 ook die van de speler) samen met het team
checken op eenvoudig Nederlands, toon en lengte.
