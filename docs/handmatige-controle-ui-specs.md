# Handmatige controle: UI-specs 021 tot en met 025

Alle handmatige controles van vijf specs in één ronde, vóór de merge naar `main`. De volgorde is zo gekozen dat je met de
eerste delen meteen klaarzet wat je later nodig hebt. Achter elk punt staat waar het vandaan komt: `023-4` is controle 4 uit
de quickstart van spec 023.

Vink af wat goed is. Klopt iets niet, zet er dan kort achter wat je zag en ga door. De punten hoeven niet in één keer.

## Voorbereiding

1. Werk je omgeving bij. Je gegevens blijven staan:

   ```powershell
   docker compose up -d --build
   ```

2. Open `https://localhost` in Chrome. Houd een tweede venster open in een privévenster of een andere browser, zodat je
   tegelijk als een andere organisatie ingelogd kunt zijn.
3. De testvideo's staan in `backend/tests/fixtures/videos/`:
   - Goed: `valid-512x256.mp4`, `valid-silent-1024x512.mp4` en `square-1024x1024.mp4`.
   - Fout: `clip.mov`, `corrupt.mp4`, `h265-512x256.mp4` en `too-large-6144x3072.mp4`.
4. Een titel van 255 tekens zet je zo op het klembord:

   ```powershell
   Set-Clipboard ('Lange titel ' * 22).Substring(0,255)
   ```

**Handig om te weten** (ontwikkelaarstools, F12):

- *Netwerk uit*: tabblad Netwerk, kies "Offline". Zet het daarna terug.
- *Netwerk traag*: tabblad Netwerk, kies "Slow 3G" of "3G".
- *Minder beweging*: Ctrl+Shift+P, typ "reduced motion" en kies "Emulate CSS prefers-reduced-motion: reduce".
- *Schermbreedte*: Ctrl+Shift+M en vul bovenaan de breedte in.

## 1. Inloggen

- [ ] **1.1** Open het inlogscherm, ook op 375 px breed. → Geen tip over accounts; "Inloggen" valt het meest op. `025-12`
- [ ] **1.2** Klik op "Beheerder? Log hier in", dan op "Organisatie? Log hier in", en ga weer naar de beheerder. → Je wisselt
  tussen de twee inlogschermen, met dezelfde soort knop. `025-13`
- [ ] **1.3** Log in als beheerder. Doe later bij 3.1 hetzelfde als organisatie, met Enter. → Werkt zoals altijd. `025-14`

## 2. Organisaties (als beheerder)

Je maakt hier meteen de organisaties A, B en C. Heb je die al, maak dan alleen voor 2.1 en 2.2 een nieuwe aan.

- [ ] **2.1** Typ bij een nieuwe organisatie een te kort wachtwoord, klik op het oogje en kies "Aanmaken". → Foutmelding; het
  wachtwoord blijft staan en zichtbaar. `025-15`
- [ ] **2.2** Verbeter het en kies "Aanmaken". → Aangemaakt; de rode waarschuwing stond boven de knop. `025-16`
- [ ] **2.3** Doe 2.1 bij de volgende organisatie met alleen het toetsenbord. → Het oogje werkt en verstuurt het formulier
  niet. `025-20`
- [ ] **2.4** Open een bestaande organisatie en klik op het oogje. → Leeg veld; het oude wachtwoord is nergens te zien. `025-17`
- [ ] **2.5** Bekijk "Organisatie wijzigen". → Waarschuwing boven "Opslaan" en boven "Wachtwoord instellen". `025-19`
- [ ] **2.6** Stel een nieuw wachtwoord in terwijl het zichtbaar is. → Daarna is het veld leeg en verborgen. `025-18`

## 3. Bovenbalk en "Quest koppelen" (als organisatie A)

- [ ] **3.1** Log in als A en kies bij "Huisstijl" twee felle kleuren. → De balk heeft de tweede kleur; het logo en het actieve
  item staan op een schuin vlak in de hoofdkleur; "Uitloggen" blijft wit. Op "Cursusbibliotheek" loopt het vlak door vanaf het
  logo. `025-21`
- [ ] **3.2** Open "Quest koppelen" in een venster van 1366 × 650. → QR-code, koppelcode en de hele uitleg in beeld zonder
  scrollen. `025-1`
- [ ] **3.3** Maak het venster 1023 en daarna 375 px breed. → Onder elkaar: QR-code, koppelcode, uitleg; niets valt buiten
  beeld. `025-2`
- [ ] **3.4** Lees alles, ook de uitleg over het beeld op het schoolscherm. → Scannen is stap 1; nergens "CMS"; geen knop
  "Kopiëren". `025-3`
- [ ] **3.5** Kies "Nieuwe koppelcode maken", eerst "Annuleren", dan bevestigen. Let op: al gekoppelde brillen van deze
  organisatie moeten daarna opnieuw gekoppeld worden. → Eerst verandert niets; daarna tonen de code en de QR-code de nieuwe
  code. `025-4`
- [ ] **3.6** Klik bij "Klassikale les" op de link over het beeld van de bril. → De uitleg daarover is open en in beeld. `025-5`
- [ ] **3.7** Zet het netwerk uit en open "Quest koppelen" via het menu. → Foutmelding links; de uitleg blijft staan. `025-6`

## 4. Videobibliotheek (als A)

**Klaarzetten als B, in het tweede venster:** upload één video, geef hem een lange beschrijving en zet hem op Publiek. Maak
daarna drie cursussen met één videoblok met die video, publiceer ze en zet ze op Publiek.

**Uploaden**

- [ ] **4.1** Sleep een bestand boven de videobibliotheek. → Het sleepvlak valt op; erboven staat "Laat los om toe te voegen".
  `023-2`
- [ ] **4.2** Laat het naast het vlak los. → Er gebeurt niets; je blijft op de pagina. `023-3`
- [ ] **4.3** Laat drie goede video's en `clip.mov` samen los op het vlak. → Venster met "1 van 3" en uitleg over `clip.mov`.
  `023-4`
- [ ] **4.4** Klik op "Uploaden". → Meteen "2 van 3"; het voortgangsvenster is open. `023-5`
- [ ] **4.5** Dubbelklik op "Uploaden". → Er start maar één video. `023-6`
- [ ] **4.6** Haal de laatste weg met de prullenbak. → Het venster sluit, de uploads gaan door. `023-7`
- [ ] **4.7** Wacht tot alles klaar is en tel. → Het voortgangsvenster sluit na 5 seconden. `023-8`
- [ ] **4.8** Bied de vier foute bestanden aan. → Bij elk bestand een duidelijke reden. Onthoud de teksten voor 5.12. `023-21`

**Aanpassen op de kaart.** Zorg nu dat A minstens vier video's heeft, waarvan één zonder beschrijving.

- [ ] **4.9** Bekijk de pagina. → Sleepvlak rechts, kaarten even hoog, gesorteerd op Naam (A–Z), geen datum. `023-1`
- [ ] **4.10** Pas een titel aan en klik ernaast. → "Opgeslagen"; na verversen klopt de titel. `023-11`
- [ ] **4.11** Maak een titel leeg en klik ernaast. → De oude titel komt terug, met uitleg. `023-12`
- [ ] **4.12** Geef een video de titel van 255 tekens en open die titel. → De hele tekst is te zien; andere kaarten verschuiven
  niet. `023-14`
- [ ] **4.13** Zet het netwerk uit en pas een beschrijving aan. → Fout op de kaart, je tekst blijft; "Opnieuw proberen" werkt
  als het netwerk weer aan staat. `023-13`
- [ ] **4.14** Zet een video van Privé op Publiek. → Meteen een groene wereldbol, zonder vraag. `023-15`
- [ ] **4.15** Zet hem op Selectief met B. → Organisatielijst met uitleg; daarna een blauw gebouw. `023-16`
- [ ] **4.16** Zet hem op Privé. → Korte waarschuwing "1 organisatie kan…"; "Annuleren" verandert niets. `023-17`
- [ ] **4.17** Bekijk de video van B. → Geen potlood, icoon of "Verwijderen"; de hele beschrijving is te openen. `023-18`
- [ ] **4.18** Verwijder een eigen video. → Eerst een bevestiging met de naam; daarna staat de focus op een kaart ernaast.
  `023-19`

## 5. Cursuseditor (als A)

**Nieuwe cursus en blokken**

- [ ] **5.1** Maak een nieuwe cursus. → Leeg canvas met de hint "Begin met + Videoblok of + Vraagblok". `025-8`
- [ ] **5.2** Klik in de hint op "+ Videoblok". → Blok met "Start"; de hint is weg, net als met de knop linksonder. `025-9`
- [ ] **5.3** Verwijder het blok en maak dat ongedaan. → De hint komt terug en gaat daarna weer weg. `025-10`
- [ ] **5.4** Open een oude cursus van vóór deze versie, als je die hebt. → Het voorbeeld met één vraag en twee videoblokken
  staat er nog. `025-11`

**Klaarzetten:** bouw in de nieuwe cursus verder tot er twee videoblokken zijn en een vraagblok met vier antwoorden.

- [ ] **5.5** Open het vraagblok. → Goed antwoord groen met vinkje, de andere rood met kruisje; geen feedbackveld. `022-1`
- [ ] **5.6** Klik op het rondje van antwoord C. → Zijbalk en canvas tonen meteen C als goed. `022-2`
- [ ] **5.7** Klik in de tekst van antwoord A en typ. → C blijft goed. `022-3`
- [ ] **5.8** Open "Gaat naar" onder antwoord A. → Grote regels met gekleurd icoon en naam; een lange naam eindigt op "…" en is
  bij aanwijzen volledig. `022-5`
- [ ] **5.9** Kies "Geen volgend onderdeel" bij een antwoord met een lijn. → De lijn verdwijnt meteen. `022-6`

**Uploaden vanuit een videoblok**

- [ ] **5.10** Wijzig iets in de cursus zonder op te slaan. Open een leeg videoblok en klik op de uploadknop. →
  Bestandskiezer, en daarna hetzelfde venster als in de videobibliotheek. `022-7`
- [ ] **5.11** Druk in dat venster op Escape. → Alleen het venster sluit; het blok en de zijbalk blijven. `022-8`
- [ ] **5.12** Bied de vier foute bestanden aan. → Dezelfde meldingen als bij 4.8. `023-21`
- [ ] **5.13** Upload een goede video en open intussen een ander videoblok. → Voortgang naast de zijbalk en in beide lijsten; de
  video is nog niet te kiezen. `022-9` `023-20`
- [ ] **5.14** Wacht tot de upload klaar is. → De video is te kiezen zonder verversen, staat nog niet in het blok, en je
  wijziging van 5.10 is er nog. `022-10` `023-20`
- [ ] **5.15** Zet het netwerk even uit tijdens een upload. Met "3G" heb je daar meer tijd voor. → "Verbinding verbroken, opnieuw
  proberen…", daarna gaat hij verder. `022-11`

**Lijnen en klikken**

- [ ] **5.16** Trek een lijn van een videoblok naar een lege plek. → Alleen "Nieuw videoblok" en "Nieuw vraagblok". `022-13`
- [ ] **5.17** Kies er een. → Het plusje onder het eerste blok verdwijnt; "Ongedaan maken" brengt het terug. `022-14`
- [ ] **5.18** Trek een lijn rechtstreeks naar een bestaand blok. → Verbonden, zonder keuzemenu. `022-15`
- [ ] **5.19** Klik op een blok terwijl je de muis iets beweegt. → De zijbalk van dat blok opent. `022-16`

**Publiceren.** Geef elk videoblok een video, zodat de cursus compleet is.

- [ ] **5.20** Bekijk de publiceerknop. → Donkere knop "Niet gepubliceerd / Publiceren", zonder pijltje. `021-1`
- [ ] **5.21** Wijzig een blok en klik op "Publiceren". → Wijziging opgeslagen, korte bevestiging zonder keuze voor
  beschikbaarheid. `021-2`
- [ ] **5.22** Bevestig. → Blauwgroene knop "Alles bijgewerkt / Gepubliceerd"; een klik opent het menu met alleen "Van bril
  halen". `021-3`
- [ ] **5.23** Wijzig een blok. → Meteen oranje "Niet bijgewerkt / Bijwerken". `021-4`
- [ ] **5.24** Klik op "Bijwerken". → Direct een nieuwe versie, geen venster. `021-5`

**Titel en beschikbaarheid**

- [ ] **5.25** Klik op de titel, wijzig hem en wacht 2 seconden. → "Opgeslagen" in het menu, de knop wordt oranje; na herladen
  staat de titel er nog. `021-6`
- [ ] **5.26** Wijzig een blok en daarna de titel, en herlaad zonder op te slaan. → De titel is bewaard, de blokwijziging niet.
  `021-7`
- [ ] **5.27** Maak de titel leeg en sluit het menu. → Uitleg bij het veld; daarna staat de oude titel er weer. `021-8`
- [ ] **5.28** Zet het netwerk uit en wijzig de titel. → "Niet opgeslagen"; de tekst blijft staan; "Opslaan" is te gebruiken.
  `021-9`
- [ ] **5.29** Wijzig een blok, dan de titel, en klik op "Ongedaan maken". → De titel blijft; alleen de laatste blokwijziging
  gaat terug. `021-10`
- [ ] **5.30** Wijzig de beschikbaarheid in het titelmenu. → De knop in de balk, het menu en het icoon bij de titel tonen
  hetzelfde; de publiceerknop verandert niet. `021-11`

**Weggaan en verwijderen**

- [ ] **5.31** Wijzig een blok en klik op "Cursusbibliotheek". → Drie keuzes; probeer ze alle drie, en Escape. `021-12`
- [ ] **5.32** Kies "Van bril halen" en bevestig. → Terug naar "Niet gepubliceerd / Publiceren". `021-14`
- [ ] **5.33** Kies "Cursus verwijderen". → Bevestiging over de hele cursus; annuleren verandert niets. `021-15`

## 6. Cursusbibliotheek (als A)

**Klaarzetten:** zorg dat A een gepubliceerde cursus heeft, een concept, en een gepubliceerde cursus met een wijziging die nog
niet gepubliceerd is.

**Overnemen van B**

- [ ] **6.1** Open een cursus van B en klik op "Toevoegen aan mijn organisatie". → Geen vraag; korte animatie; de knop wordt
  groen met "Overgenomen", op dezelfde plek. `024-1`
- [ ] **6.2** Sluit het venster. → Label "Al overgenomen" op de kaart; het aantal overgenomen cursussen is één hoger. `024-2`
- [ ] **6.3** Open dezelfde cursus opnieuw. → Meteen groen, geen animatie. `024-3`
- [ ] **6.4** Zet "minder beweging" aan en neem een tweede cursus over. → Geen animatie, wel meteen groen. `024-4`
- [ ] **6.5** Zet het netwerk uit en neem de derde cursus over. → Uitleg boven de knop, niet groen. `024-5`
- [ ] **6.6** Probeer het nog eens met het netwerk uit en sluit meteen het venster. → Korte melding met de naam van de cursus.
  `024-7`
- [ ] **6.7** Zet het netwerk op traag en dubbelklik op de knop. → "Bezig met toevoegen…"; de cursus is nu wel overgenomen, en
  maar één keer. `024-5` `024-6`

**Eigen kopie**

- [ ] **6.8** Kies bij een overgenomen cursus "Aanpassen" en dan "Annuleren". → Een tekst met de naam van B; daarna is er niets
  veranderd. `024-8`
- [ ] **6.9** Doe het opnieuw en kies "Kopie maken". → De editor opent met de kopie. `024-9`
- [ ] **6.10** Open het titelmenu van die kopie. → "Privé" vast, met "Gebaseerd op … van …". `021-13`
- [ ] **6.11** Ga terug en klik op de beschikbaarheid van de kopie. → Geen menu; de tooltip legt uit waarom. `024-15`

**Kaarten en beschikbaarheid**

- [ ] **6.12** Bekijk de kaarten in alle tabbladen. → Geen versienummer, datum of "bewerkt", ook niet in een melding; de labels
  zijn er nog; kaarten even hoog. `024-10`
- [ ] **6.13** Zet de gepubliceerde cursus van Privé op Publiek. → Meteen bewaard; je blijft in de bibliotheek; B ziet de cursus.
  `024-11`
- [ ] **6.14** Zet hem op Selectief met B. → Lijst met organisaties en uitleg over de eigen organisatie; C ziet de cursus niet.
  `024-12`
- [ ] **6.15** Zet hem op Privé. → Bevestiging; "Annuleren" verandert niets. `024-13`
- [ ] **6.16** Zet het concept op Publiek. → Bewaard; andere organisaties zien het nog niet. `024-14`
- [ ] **6.17** Klik naast de knoppen op een kaart. → Eigen cursus: de editor. Andere cursus: het venster met versie en datum.
  `024-16`
- [ ] **6.18** Bekijk als beheerder de video's en het logboek. → Overal Privé, Selectief en Publiek, net als bij "Mijn cursussen".
  `023-22`

## 7. Alleen met het toetsenbord

Gebruik Tab, Shift+Tab, Enter, spatie, pijltjes en Escape. Bij elk punt moet alles lukken en moet je steeds zien waar je bent.

- [ ] **7.1** Videobibliotheek: 4.3 met "Bestanden kiezen", 4.4, 4.6, 4.10, 4.11, 4.14 tot en met 4.18, en 5.13. `023-23`
- [ ] **7.2** Editor, blokken: 5.5, 5.6, 5.8 tot en met 5.10 en 5.14. `022-17`
- [ ] **7.3** Editor, balk: 5.21, 5.25, 5.30, 5.31 en 5.32. `021-17`
- [ ] **7.4** Cursusbibliotheek: 6.1, 6.8, 6.13 en 6.14. `024-17`

## 8. Schermbreedte en huisstijl

- [ ] **8.1** Editor met een titel van 5 en van 255 tekens, op 1024 en 1920 px. → Eén regel, knoppen direct na de titel, een
  lange titel eindigt op "…", rechts verschuift niets. `021-16`
- [ ] **8.2** Editor op 1024 px met een lopende upload. → Niets valt buiten de zijbalk; "Verwijderen" is te bereiken. `022-19`
- [ ] **8.3** Editor met een rode en daarna een groene huisstijl. → Bloktypes en antwoorden blijven te herkennen aan icoon en
  teken. `022-18`
- [ ] **8.4** Videobibliotheek op 1024 en 800 px. → Niets valt buiten beeld; op 800 px staat het sleepvlak boven de kaarten.
  `023-25`
- [ ] **8.5** Cursusbibliotheek op 1280, 901 en 375 px. → Menu en teksten vallen niet buiten beeld. `024-19`

## 9. Met extra spullen

Heb je dit nu niet, sla het dan over en laat het open in de backlog.

- [ ] **9.1** Scan de QR-code met een echte Quest 3, van 30 tot 60 cm. → De Quest is gekoppeld. `025-7`
- [ ] **9.2** Schermlezer (Windows: Ctrl+Win+Enter): 4.4 en 4.10. → Stap en "Opgeslagen" worden genoemd; geen procenten.
  `023-24`
- [ ] **9.3** Schermlezer: 6.1, 6.5 en 6.13. → Gelukt, mislukt en opgeslagen worden genoemd. `024-18`
- [ ] **9.4** Doe 4.1 tot en met 4.4 ook in Firefox en Edge. → Slepen werkt hetzelfde.
- [ ] **9.5** Alleen met een oude cursus waarin feedback bij een vraag staat: sla die op en bekijk de vraag in de klassikale les.
  → De oude feedback staat er nog. `022-4`

## Niet met de hand te doen

Bij deze punten moet de server een upload weigeren. Het uploadvenster houdt foute bestanden al eerder tegen, dus dat krijg je
met de hand niet voor elkaar. De e2e-tests bootsen het na: `022-12`, `023-9`, `023-10`, en het deel "fout" van `023-24`.

## Na afloop

- [ ] Alles goed, of wat niet klopte is genoteerd en besproken.
- [ ] De vijf specs zijn afgevinkt in `docs/backlog.md`; wat bij 9 open bleef, staat daar nog.
