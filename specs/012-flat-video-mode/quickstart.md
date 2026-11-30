# Quickstart: Platte video's naast 360°-video's valideren

## Voorbereiding

- De testomgeving draait zoals bij eerdere features (`start-test.bat`, of `docker compose up`);
  de migratie `20261130000001_video_mode.js` draait mee.
- Testvideo's: `backend/tests/fixtures/videos/` (zie `make-fixtures.sh`, research R13), plus een
  gewone telefoonvideo (liggend en staand) voor de handmatige test.
- Twee organisaties A en B, zoals in specs/009–011.

## Automatische tests

```powershell
cd backend; npm test
```

```powershell
cd frontend; npm test
```

```powershell
cd e2e; npx playwright test tests/012-flat-video-mode
```

Wat ze moeten aantonen:

| Test | Bewijst |
| --- | --- |
| unit `backend/tests/unit/videoMode.test.js` en `frontend/tests/video-mode.test.js` (gedeelde `video-mode-cases.json`) | type- en resolutieregel gelijk in browser en server (FR-001, FR-002a, SC-002) |
| unit `courseCheck.test.js` / `completeness` met `course-check-cases.json` | `mixedVideoModes` (FR-009) |
| integratie `videoUpload.test.js` | 640×360 en 1024×1024 worden "flat"; 2:1 wordt "360"; te groot per type geweigerd (FR-001 – FR-004) |
| integratie `videoModeApi.test.js` (nieuw) | bestaande video's "360" na migratie; type niet te wijzigen via `PUT /videos/:id` (FR-004, FR-005) |
| integratie `courseVideoMode.test.js` (nieuw) | opslaan gemengd → 400 `validation_failed` en concept ongewijzigd; publiceren gemengd → `mixedVideoModes`; wisselen van type in nieuwe versie; oude versie houdt type (FR-006 – FR-010) |
| integratie `questCourses.test.js` | `videoMode` in lijst en download, gelijk, `"360"` zonder video's, type van de live versie en niet van het concept, `downloadSizeBytes` klopt (FR-014, FR-015) |
| integratie `questCourseReferences.test.js`, `courseReferenceVersions.test.js` | overgenomen cursus: type van gekozen versie; `newVersion.videoMode` (FR-016, FR-016a) |
| integratie `courseLibrary.test.js`, `courseStatus.test.js` | `videoMode`/`liveVideoMode` in bibliotheek en overzicht (FR-012, FR-013) |
| e2e `012-flat-video-mode/*.spec.js` | US1 – US6 in de browser |

## Handmatige controle (SC-001, SC-005)

1. Als A: upload een liggende telefoonvideo. Het venster toont "Platte video"; na het uploaden
   staat "Plat" in de bibliotheek en is de thumbnail niet uitgerekt (balken).
2. Upload een staande 4K-telefoonvideo (2160×3840): geaccepteerd.
3. Upload een 360°-video: venster en bibliotheek tonen "360°".
4. Nieuwe cursus → kies de platte video. Kop toont "Plat"; in de videokeuze staan de
   360°-video's onderaan, grijs, met alleen het label "360°" (de reden als tooltip). Maak af en publiceer binnen 5 minuten.
5. Haal de video weg: alle video's zijn weer kiesbaar. Kies een 360°-video en publiceer: het
   overzicht toont de nieuwe versie als 360°; vóór het publiceren stond "Op de Quest: versie 1 ·
   Plat".
6. Filter in de video- en cursusbibliotheek op "Plat" en controleer de uitkomst.
7. Als B: neem de platte cursus van A over; A publiceert een 360°-versie; B ziet de zin "Let op:
   de nieuwe versie gebruikt 360°-video's in plaats van platte video's."
8. Vraag als Quest `GET /api/quest/v1/courses` op: de cursussen hebben het juiste `videoMode`.

### Resultaten handmatige test (2026-11-30)

| Stap | Uitkomst |
| --- | --- |
| 1 | Goed: de liggende video wordt meteen als "Plat" herkend, dat is direct duidelijk. |
| 2 | Goed. |
| 3 | Goed. |
| 4 | Goed, publiceren lukt en "Plat" blijft staan. De tekst "Past niet in deze cursus" was niet ideaal: aangepast, de uitgeschakelde video's tonen nu alleen hun label "360°"/"Plat". Wens: eigen cursussen ook in de cursusbibliotheek, apart van de rest (backlog). |
| 5 | Goed. |
| 6 | Goed. Wens: "plat" of "360" in het zoekveld moet ook werken (backlog). |
| 7 | Goed. Het venster van een overgenomen cursus is erg druk (backlog, UI-refactor). |
| 8 | Goed. |

