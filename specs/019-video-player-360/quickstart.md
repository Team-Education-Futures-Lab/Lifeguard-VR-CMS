# Quickstart: Video's afspelen in het CMS, met rondkijken in 360°

**Feature**: [spec.md](spec.md) | **Plan**: [plan.md](plan.md) | Contracten: [api](contracts/api.md),
[ui](contracts/ui.md) | Data: [data-model](data-model.md)

## Voorbereiding

1. Start de e2e-omgeving met nginx (`X-Accel-Redirect` en `Range` zoals in productie):
   `cd e2e; npm run test:local -- --keep` (https://localhost:9443).
2. Maak drie organisaties: **A**, **B** en **C**, en een beheerder.
3. A uploadt:
   - **V1** "Strand overzicht", 360° (2:1), met een herkenbaar punt in het midden en een ander achter;
   - **V2** "Redding bij de pier", plat;
   - **V3** een 360°-video van ongeveer 2 GB (voor SC-001 en SC-002);
   - **V4** een 360°-video van 5760×2880 (de grootste toegestane breedte);
   - **V5** een video met een naam van 200 tekens.
   A zet V1 op "Algemeen beschikbaar" en V2 op "Selectief beschikbaar" voor B.
4. B maakt een concept **K1** met V1 en V2 in twee onderdelen. A maakt cursus **K2** met V2, publiceert en
   deelt hem; C maakt er een eigen kopie van ("Aanpassen"), zodat C V2 als meegekregen video heeft.

## Automatische tests

```powershell
cd backend; npm test
```

```powershell
cd frontend; npm test
```

```powershell
cd e2e; npm run test:local
```

Het echte afspelen, `Range` via nginx, het rondkijken in WebGL en "sluiten stopt het laden" staan in
`e2e/tests/019-video-player-360/`; toegangsregels en 404-pariteit in
`backend/tests/integration/videoFile.test.js` (research R13).

## Scenario's (handmatig)

Doe 1–9 in Chrome, Edge en Firefox.

1. **Bibliotheek, plat (US1)**: als A op de afspeelknop van V2 klikken. Verwacht: speler boven de
   bibliotheek, beeld binnen enkele seconden, geluid. Op de naam klikken opent het venster, niet de speler.
   In het venster de afspeelknop: speler boven het venster; Escape sluit alleen de speler.
2. **Bediening (US1)**: pauzeren, halverwege op de tijdbalk klikken, geluid uit/aan, volume, volledig scherm
   aan/uit. Controleer de teksten tegen [contracts/ui.md](contracts/ui.md). Tijd als `1:23 / 4:56`.
3. **Alleen toetsenbord (SC-005)**: met Tab naar de afspeelknop, Enter, Tab door alle knoppen (focus blijft in
   de speler), ← → op de tijdbalk, Escape. Focus staat weer op de afspeelknop; zoekterm, filter en
   scrollpositie van de bibliotheek ongewijzigd.
4. **Rondkijken (US2)**: V1 openen. Verwacht: midden van het beeld vooruit. Slepen naar links toont wat
   rechts lag; helemaal rond kan; omhoog en omlaag stopt recht boven/onder. Pijltjes met focus op het beeld,
   muiswiel, + en −, "Vooruit kijken". Daarna hetzelfde in volledig scherm. V2 (plat) heeft geen knoppen
   voor rondkijken.
5. **Terugval**: in Chrome met `chrome://flags` WebGL uitgezet (of `--disable-webgl`): V1 speelt plat met de
   melding "Rondkijken werkt niet in deze browser. Je ziet de hele video plat."
6. **Editor (US3, SC-006)**: als B K1 openen zonder wijzigingen. Afspeelknop op het blok (blok wordt niet
   geselecteerd of verplaatst), in het paneel ("Canvas + paneel"), in het venster ("Canvas") en in "Lijst".
   Na elke keer: geen "niet opgeslagen", ongedaan maken niet beschikbaar geworden, Delete en Ctrl+Z deden
   tijdens het kijken niets. Daarna een wijziging maken, video bekijken, Ctrl+Z: de wijziging gaat terug.
7. **Editor, video die je niet meer mag kiezen (US3, US6)**: A trekt de deling van V2 met B in en verwijdert
   V2 daarna. B speelt V2 af in K1 (lukt), en in de bibliotheek staat V2 niet meer. C speelt V2 af in de
   eigen kopie van K2 (lukt).
8. **Videokeuze (US4)**: in K1 de keuze openen, zoeken, scrollen, afspeelknop bij een video en bij een
   uitgeschakelde video (andere soort). Na sluiten: keuze nog open met dezelfde zoekterm en scrollpositie,
   niets gekozen.
9. **Beheer (US5)**: als beheerder V1 afspelen vanuit het overzicht en vanuit het venster; ook een video met
   "Verwijderd" (nog in een cursus). De inforegel toont de organisatie zonder icoon.
10. **Toegang (US6, SC-004)**: in de ontwikkelhulpmiddelen het adres van V2 (`…/videos/<id>/file`) kopiëren.
    - als C (niet gedeeld) openen → 404, dezelfde body als `…/videos/999999/file`;
    - uitgelogd openen → 401;
    - als A het adres van de editor van B (`…/courses/<K1>/steps/<stap>/videos/<V2>/file`) → 404;
    - als docent `/api/admin/videos/<id>/file` → geweigerd; als beheerder het organisatieadres → geweigerd;
    - `https://localhost:9443/internal/videos/…` rechtstreeks → 404.
11. **Streamen (SC-001, SC-002)**: V3 openen en in het tabblad Netwerk kijken: de eerste verzoeken zijn
    `206`, het beeld start binnen 3 s; spoelen naar 80% start binnen 3 s met een nieuw `Range`-verzoek. Na
    10 s sluiten: opgehaald < 200 MB en daarna geen verzoeken meer.
12. **Meldingen (FR-026)**: speler open laten, het netwerk uitzetten en spoelen → "De video kon niet worden
    geladen…" met "Opnieuw"; netwerk aan, "Opnieuw" → speelt verder vanaf hetzelfde punt. Als A V1 verwijderen
    terwijl C hem in de bibliotheek open heeft en dan spoelen → "Deze video is niet (meer) beschikbaar."
13. **Zeer brede video**: V4 in de drie browsers openen en noteren of hij vloeiend, haperend of niet speelt
    (research R5); "niet" moet de melding "kan in deze browser niet worden afgespeeld" geven.

## Live (na deployen naar de VPS)

Achter LiteSpeed moet `Range` doorkomen (research R3):

```powershell
curl.exe -s -o NUL -D - -H "Range: bytes=0-1023" -b "<sessiecookie uit de browser>" https://lifeguard.interactievetechnologie.nl/api/organisation/videos/<id>/file
```

Verwacht: `HTTP/2 206`, `Content-Range: bytes 0-1023/…`, `Content-Type: video/mp4`. Daarna scenario 1, 4 en
11 op het live domein. Komt er `200` met het hele bestand, dan geeft LiteSpeed `Range` niet door
(instelling van de webserver, zie `docs/deployment-vps.md`).

## Afronden

- `docs/backlog.md`: "Video's afspelen in het CMS" als gebouwd (spec 019).
- "Gewijzigd in spec 019" bij de regels over afspelen in specs 002, 003, 009 en 014.
- Contracten van 002, 003, 004 en 014: verwijzing naar `fileUrl` en de `/file`-routes.
- `docs/deployment-vps.md`: LiteSpeed moet `Range` doorgeven.
