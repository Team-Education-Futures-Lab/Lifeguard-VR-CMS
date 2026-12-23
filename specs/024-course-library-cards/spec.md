# Feature Specification: Cursusbibliotheek: duidelijk overnemen en beschikbaarheid op de card

**Feature Branch**: `Development` (spec-map: `specs/024-course-library-cards`)

**Created**: 2026-12-23

**Status**: Draft

**Input**: User description: "Verbeter de bestaande cursusbibliotheek. Gebruikers zijn docenten met enige technische
ervaring. Waarom: de tekst bij het overnemen van een cursus werd niet gelezen en het was niet duidelijk dat overnemen
gelukt was." De volledige wensen (overnemen zonder melding vooraf, groene knop "Overgenomen", korte melding bij
aanpassen, beschikbaarheid op de card, minder informatie op de card, minder beweging) zijn verwerkt in de requirements
hieronder.

**Bronnen**: `docs/requirements.docx` FR-12 (delen en overnemen), FR-09 (beschikbaarheid bij publiceren) en NFR-03
(eenvoudige taal).

**Past eerder gedrag aan**:

| Feature | Onderdeel | Wat verandert |
|---------|-----------|---------------|
| 006 | FR-019 | Versienummer en publicatiedatum staan alleen nog in de editor, niet meer in het overzicht. |
| 009 | FR-015 | Versienummer en publicatiedatum staan alleen nog in het cursusvenster. |
| 010 | FR-001, FR-002 | Overnemen vraagt niet meer eerst om bevestiging; "Toegevoegd" wordt "Overgenomen". |
| 010 | FR-006, FR-012, FR-017 | Op de card noemen de meldingen geen versienummer meer. |
| 011 | FR-002 | De bevestiging bij aanpassen krijgt een korte, vaste tekst. |
| 012 | FR-012 | Een afwijkend soort video op de Quest staat niet meer op de card. |
| 015, 016 | 015 FR-004 en FR-006; 016 FR-012 | De versie en datum op de Quest en "bewerkt …" verdwijnen van de card. |
| 009, 016 | Beschikbaarheid op de kaart | Wordt een knop met icoon, tekst en kleur, ook bij cursussen die nog niet gepubliceerd zijn. |

De genoemde eisen zijn in die specs zelf aangepast, met "gewijzigd door spec 024".

## Begrippen

- **Card**: het blok van één cursus in de cursusbibliotheek (in eerdere specs "kaart").
- **Eigen cursus**: een cursus waarvan de organisatie van de docent eigenaar is, ook een eigen kopie.
- **Overnemen**: een gedeelde cursus van een andere organisatie toevoegen aan de eigen organisatie. De cursus blijft van
  de andere organisatie.
- **Eigen kopie**: de cursus die ontstaat als een docent een overgenomen cursus aanpast.
- **Cursusvenster**: het venster met alle informatie dat opent na een klik op de card van een gedeelde of overgenomen
  cursus.
- **Beschikbaarheid**: wie een cursus ziet. **Privé**: alleen de eigen organisatie. **Selectief**: de eigen organisatie
  en gekozen organisaties. **Publiek**: alle organisaties.
- **Informatieblok**: het deel van de card waar nu de publicatiestatus, de versie op de Quest en de aantallen staan.

## Clarifications

### Session 2026-12-23

- Q: Waar kan een docent een cursus overnemen: alleen in het cursusvenster of ook op de card? → A: Alleen in het
  cursusvenster (FR-001).
- Q: Welke labels blijven op de card van een eigen cursus? → A: Alle labels, buiten het informatieblok (FR-019).
- Q: Welke tekst staat op de knop vóór het overnemen? → A: "Toevoegen aan mijn organisatie", zoals nu (FR-001).
- Q: Mag er nog een versienummer of datum op de card staan, bijvoorbeeld in een melding? → A: Nee, nergens (FR-018).
- Na het bouwen: een publieke cursus die al is overgenomen opent meteen het venster van de overgenomen cursus (FR-007).
- Na het bouwen: de vraag bij het verwijderen van een overgenomen cursus zegt niet meer dat het origineel blijft (FR-025).
- Na het bouwen: het label "Eigen" verdwijnt van eigen cursussen (FR-019).
- Na het bouwen: titel en beschrijving van een eigen cursus zijn op de card te wijzigen; ze zien eruit als gewone tekst (US5).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Overnemen en zien dat het gelukt is (Priority: P1)

Een docent neemt met één klik een cursus van een andere organisatie over en ziet aan de knop zelf dat het gelukt is.

**Why this priority**: dit is de aanleiding. Testers lazen de tekst vooraf niet en wisten daarna niet of het gelukt was.

**Independent Test**: neem een gedeelde cursus over, met en zonder "minder beweging". Herhaal dit terwijl de server niet
bereikbaar is.

**Acceptance Scenarios**:

1. **Given** het cursusvenster van een cursus die de organisatie nog niet heeft, **When** de docent op "Toevoegen aan
   mijn organisatie" klikt, **Then** start het overnemen meteen, zonder vraag of melding vooraf.
2. **Given** het overnemen is gelukt, **When** de knop verandert, **Then** speelt één korte animatie en is de knop daarna
   groen met een vinkje en de tekst "Overgenomen".
3. **Given** het systeem van de docent staat op "minder beweging", **When** het overnemen lukt, **Then** is er geen
   animatie en is de knop meteen groen met "Overgenomen".
4. **Given** het overnemen mislukt, **When** de fout bekend is, **Then** staat bij de knop wat er misging en wat de docent
   kan doen, wordt de knop niet groen en kan de docent het opnieuw proberen.
5. **Given** een net overgenomen cursus, **When** de docent het venster sluit, **Then** staat op de card "Al overgenomen",
   en staat de cursus zonder verversen in het tabblad met overgenomen cursussen.
6. **Given** een cursus die eerder is overgenomen, **When** de docent erop klikt bij de publieke cursussen, **Then** opent
   meteen hetzelfde venster als bij de overgenomen cursussen, zonder van tabblad te wisselen.

---

### User Story 2 - De beschikbaarheid zien en aanpassen op de card (Priority: P1)

Een docent ziet op de card van een eigen cursus wie hem kan zien, en past dat daar aan zonder de editor te openen.

**Why this priority**: dit scheelt bij elke wijziging een omweg via de editor en maakt de cursusbibliotheek gelijk aan de
videobibliotheek.

**Independent Test**: zet een eigen cursus op de card achtereenvolgens op Publiek, Selectief en Privé, ververs de pagina
en controleer als andere organisatie wat er zichtbaar is.

**Acceptance Scenarios**:

1. **Given** een eigen cursus, **When** de docent de card bekijkt, **Then** staat daar de beschikbaarheid met hetzelfde
   icoon, dezelfde tekst en dezelfde kleur als in de cursuseditor.
2. **Given** een eigen cursus die Privé is, **When** de docent op de beschikbaarheid klikt en Publiek kiest, **Then** is
   dat meteen bewaard, toont de card Publiek en blijft de docent in de cursusbibliotheek.
3. **Given** een eigen cursus, **When** de docent Selectief kiest, **Then** kan de docent organisaties aanvinken en staat
   erbij dat de eigen organisatie altijd toegang houdt; de keuze geldt pas na bevestigen met minstens één organisatie.
4. **Given** een cursus die al Selectief is, **When** de docent opnieuw Selectief kiest, **Then** zijn de gekozen
   organisaties aangevinkt en aan te passen.
5. **Given** een gepubliceerde, publieke cursus, **When** de docent Privé kiest en andere organisaties daardoor toegang
   verliezen, **Then** volgt alleen een bevestiging als zo'n organisatie de cursus heeft overgenomen (gewijzigd door spec 026);
   bij annuleren verandert er niets.
6. **Given** het opslaan mislukt, **When** de fout bekend is, **Then** leest de docent dat en toont de card de oude
   beschikbaarheid.
7. **Given** een eigen kopie, **When** de docent de beschikbaarheid bekijkt, **Then** staat er Privé en is te lezen waarom
   dat niet te wijzigen is.
8. **Given** een gedeelde of overgenomen cursus van een andere organisatie, **When** de docent de card bekijkt, **Then**
   is daar geen beschikbaarheid te zien of aan te passen.

---

### User Story 3 - Pas bij aanpassen lezen dat er een kopie komt (Priority: P2)

Een docent die een overgenomen cursus wil aanpassen, leest op dat moment in twee zinnen dat er een eigen kopie komt.

**Why this priority**: de uitleg staat dan op het moment dat die ertoe doet. Zonder dit werkt overnemen ook.

**Independent Test**: kies bij een overgenomen cursus "Aanpassen", annuleer, en maak daarna wel een kopie.

**Acceptance Scenarios**:

1. **Given** een overgenomen cursus van "Reddingsbrigade Noord", **When** de docent "Aanpassen" kiest, **Then** verschijnt
   "Deze cursus is van Reddingsbrigade Noord. Wil je hem aanpassen, dan maak je een eigen kopie." met de knoppen
   "Annuleren" en "Kopie maken".
2. **Given** die melding, **When** de docent "Annuleren" kiest of op Escape drukt, **Then** verandert er niets en is de
   docent terug in het cursusvenster.
3. **Given** die melding, **When** de docent "Kopie maken" kiest, **Then** wordt de kopie gemaakt en opent de editor met
   die kopie, zoals nu.
4. **Given** het maken van de kopie mislukt, **When** de fout bekend is, **Then** leest de docent wat er misging en is de
   overgenomen cursus er nog.

---

### User Story 4 - Een rustige card (Priority: P2)

Een docent ziet op de card alleen wat nodig is om een cursus te herkennen, en opent de card voor de rest.

**Why this priority**: minder tekst maakt de belangrijke labels beter zichtbaar, maar de andere verbeteringen werken ook
zonder.

**Independent Test**: bekijk in elk tabblad een card en vergelijk hem met de lijst in FR-018 en FR-019. Klik daarna op de card.

**Acceptance Scenarios**:

1. **Given** een card in een van de drie tabbladen, **When** de docent hem bekijkt, **Then** staat er geen versienummer of
   publicatiedatum van de Quest, en staan in het informatieblok alleen de aantallen video's en vragen.
2. **Given** een cursus met een ander label, zoals "Concept" of "Nieuwe versie beschikbaar", **When** de docent de card
   bekijkt, **Then** is dat label er nog, buiten het informatieblok.
3. **Given** een gedeelde of overgenomen cursus, **When** de docent op de card klikt, **Then** opent het cursusvenster met
   alle informatie, ook de versie en publicatiedatum.
4. **Given** een eigen cursus, **When** de docent op de card klikt, maar niet op de titel, de beschrijving, de
   beschikbaarheid of een andere knop, **Then** opent de editor, zoals nu.

---

### User Story 5 - Titel en beschrijving wijzigen op de card (Priority: P2)

Een docent klikt op de titel of beschrijving van een eigen cursus en wijzigt die daar, zonder de editor te openen.

**Why this priority**: het scheelt een omweg, maar kan ook in de editor.

**Independent Test**: wijzig op de card de titel en de beschrijving, ververs de pagina en open daarna de editor.

**Acceptance Scenarios**:

1. **Given** een eigen cursus, **When** de docent op de titel of beschrijving klikt, **Then** wordt die tekst een tekstvak op
   dezelfde plek; de cards verschuiven niet.
2. **Given** een open tekstvak, **When** de docent ernaast klikt of (bij de titel) op Enter drukt, **Then** is de tekst bewaard
   en opent de editor niet. Escape bewaart niet.
3. **Given** een gepubliceerde cursus zonder andere wijzigingen, **When** de tekst is bewaard, **Then** is die meteen live, zonder
   knop of melding.
4. **Given** het bewaren mislukt, **When** de fout bekend is, **Then** blijft de getypte tekst staan met "Opnieuw proberen" en
   "Annuleren".

### Edge Cases

- **Twee keer klikken op overnemen**: de cursus wordt één keer overgenomen. Zolang het bezig is, is dat aan de knop te
  zien en doet een tweede klik niets.
- **Een collega nam de cursus intussen al over**: geen fout; de knop toont "Overgenomen", zonder animatie.
- **De cursus wordt intussen niet meer gedeeld of is verwijderd**: de docent leest dat de cursus niet meer beschikbaar is
  en de card verdwijnt, zoals nu.
- **Het venster sluit terwijl het overnemen bezig is**: het overnemen gaat door. Mislukt het daarna, dan ziet de docent
  dat alsnog.
- **Het venster wordt opnieuw geopend terwijl het overnemen nog bezig is**: de knop toont dat het bezig is.
- **De organisatie heeft al een eigen kopie**: de bestaande hint blijft en overnemen blijft mogelijk.
- **"Minder beweging" wordt aangezet terwijl het CMS open is**: de volgende keer overnemen speelt geen animatie.
- **Niet-gepubliceerde cursus op Publiek of Selectief**: mag, zoals in de editor. Andere organisaties zien de cursus pas
  na publiceren.
- **Geen andere organisaties**: Selectief is niet te kiezen, met uitleg.
- **Een collega wijzigde de beschikbaarheid intussen**: de docent beslist op basis van de stand op dat moment, niet van
  een oude card.
- **Een cursus is intussen verwijderd door een collega**: bij het wijzigen leest de docent dat, en de card verdwijnt.
- **Bestaande waarschuwing over video's in een gedeelde cursus**: verschijnt ook als de docent vanaf de card deelt, met
  de inhoud van nu. Bij annuleren blijft de oude beschikbaarheid staan.
- **Zoeken en filteren**: een wijziging van de beschikbaarheid laat de card niet verspringen of verdwijnen.
- **Lange naam van een organisatie**: de melding bij aanpassen blijft leesbaar en de knoppen blijven in beeld.

## Requirements *(mandatory)*

### Functional Requirements

**Overnemen**

- **FR-001**: Overnemen MUST direct starten na een klik op de knop "Toevoegen aan mijn organisatie" in het cursusvenster,
  zonder bevestiging of andere melding vooraf. De card MUST NOT een knop hebben om over te nemen.
- **FR-002**: Zolang het overnemen bezig is, MUST dat aan de knop te zien zijn en MUST een volgende klik niets doen.
- **FR-003**: Na gelukt overnemen MUST de knop op dezelfde plek groen worden, met een vinkje en de tekst "Overgenomen". De
  knop MUST dan niet nog eens kunnen overnemen. "Bekijken" MUST ernaast staan, zoals nu bij een overgenomen cursus.
- **FR-004**: Bij die overgang MUST één animatie van hooguit 1 seconde spelen. Ze MUST pas starten als het overnemen echt
  gelukt is en MUST NOT de bediening tegenhouden.
- **FR-005**: Vraagt het systeem van de gebruiker om minder beweging, dan MUST er geen animatie spelen en MUST de groene
  status meteen verschijnen.
- **FR-006**: Bij mislukken MUST een uitleg in het cursusvenster staan: wat er misging en wat de gebruiker kan doen. Die
  MUST blijven staan tot de gebruiker het opnieuw probeert of het venster sluit. De knop MUST NOT groen worden en MUST weer te
  gebruiken zijn. Is het venster al gesloten, dan MUST de uitleg als korte melding onderaan het scherm verschijnen.
- **FR-007**: Klikken op een publieke cursus die al is overgenomen MUST meteen het venster van de overgenomen cursus openen,
  in hetzelfde tabblad. Alleen direct na het overnemen MUST het venster met de groene status blijven staan.
- **FR-008**: Na overnemen MUST de lijst en het aantal van de overgenomen cursussen en het label op de card direct kloppen,
  zonder verversen.

**Een overgenomen cursus aanpassen**

- **FR-009**: Pas als de gebruiker een overgenomen cursus wil aanpassen, MUST deze melding verschijnen: "Deze cursus is van
  [organisatie]. Wil je hem aanpassen, dan maak je een eigen kopie." met de naam van de eigenaar, en precies twee knoppen:
  "Annuleren" en "Kopie maken".
- **FR-010**: "Annuleren" en Escape MUST de melding sluiten zonder iets te wijzigen. Alleen "Kopie maken" MUST een kopie
  maken en daarna de editor openen. Wat er met de kopie en het origineel gebeurt, verandert niet (feature 011).

**Beschikbaarheid op de card**

- **FR-011**: De card van elke eigen cursus MUST de beschikbaarheid tonen met icoon én tekst (Privé, Selectief of
  Publiek) in de vaste kleur, gelijk aan de cursuseditor. Dit MUST ook gelden als de cursus nog niet gepubliceerd is.
- **FR-012**: Klikken op de beschikbaarheid MUST de drie keuzes tonen en MUST NOT de card of de editor openen.
- **FR-013**: Privé of Publiek kiezen MUST meteen worden bewaard, zonder knop "Opslaan", behalve in het geval van FR-015.
  Er MUST een korte melding komen of het gelukt is. Bij mislukken MUST de oude beschikbaarheid zichtbaar blijven.
- **FR-014**: Selectief kiezen MUST een lijst met organisaties openen, met de al gekozen organisaties aangevinkt en de
  tekst dat de eigen organisatie altijd toegang houdt. De keuze MUST pas gelden na bevestigen met minstens één organisatie.
- **FR-015**: De bestaande vragen bij het wijzigen van de beschikbaarheid (toegang die organisaties verliezen, en
  video's die niet Publiek zijn) MUST vanaf de card hetzelfde werken als in de editor.
- **FR-016**: De beschikbaarheid wijzigen MUST NOT een nieuwe versie maken, de inhoud van de cursus wijzigen of de plek van
  de card in de lijst veranderen.
- **FR-017** *(gewijzigd door spec 027: de reden verschijnt binnen 0,2 seconde, en meteen bij focus met het toetsenbord)*: De beschikbaarheid van een eigen kopie MUST als Privé te zien zijn, met de reden waarom ze vast staat. Bij
  cursussen van andere organisaties MUST de card geen beschikbaarheid tonen en MUST wijzigen onmogelijk zijn, ook buiten het
  scherm om.

**Een overgenomen cursus verwijderen**

- **FR-025**: De vraag bij het verwijderen van een overgenomen cursus MUST NOT meer zeggen dat de cursus van de andere
  organisatie blijft bestaan. Kan de cursus daarna niet opnieuw worden toegevoegd, dan MUST dat er nog staan.

**Titel en beschrijving op de card**

- **FR-026**: Titel en beschrijving van een eigen cursus MUST op de card te wijzigen zijn met een klik op de tekst. In rust MUST
  de tekst eruitzien als op andere cards; bij hover en focus MUST de tekst gemarkeerd zijn. Er is geen potlood (gewijzigd door spec 026).
- **FR-027**: De tekst MUST bewaard worden bij het verlaten van het tekstvak en, bij de titel, met Enter. Escape MUST NOT bewaren.
  Titel (255 tekens) en beschrijving (1000 tekens) zijn verplicht; een lege tekst MUST NOT worden bewaard.
- **FR-028**: Een klik in of naast een open tekstvak MUST NOT de editor openen. De editor MUST altijd de laatst bewaarde
  tekst tonen, ook bij meteen doorklikken.
- **FR-030**: Bij een gepubliceerde cursus MUST een nieuwe titel of beschrijving meteen als nieuwe versie live gaan, zonder knop of
  melding. Staan er al andere wijzigingen klaar, of is het een concept, dan MUST de tekst alleen worden bewaard: onafgemaakt werk
  MUST NOT zo live gaan. Lukt publiceren niet, dan MUST de docent dat lezen.
- **FR-029**: De afbeelding van een eigen cursus MUST een link naar de editor zijn, zodat die ook met het toetsenbord te openen is.

**Inhoud van de card**

- **FR-018**: De regel met de versie en publicatiedatum op de Quest MUST van alle cards verdwijnen. Een card
  MUST NOT nog een versienummer of datum noemen, ook niet in een melding: die luidt dan "Nieuwe versie beschikbaar",
  "Nieuwere versie beschikbaar" of de reden van intrekken met "Jullie houden de huidige versie." In het
  informatieblok MUST alleen het aantal video's en vragen staan; ook "bewerkt …" verdwijnt daar.
- **FR-019** *(gewijzigd door spec 027: als herkomst alleen het icoon en de naam van de organisatie, en een nieuw label "Al een eigen kopie")*: Titel, afbeelding, logo, beschrijving, herkomst, 360°/plat en "Verwijderen" MUST blijven, behalve het label
  "Eigen": dat MUST NOT op een eigen cursus staan. Een eigen kopie MUST wel "Gebaseerd op …" tonen. Ook deze labels
  MUST blijven, buiten het informatieblok: de status (Concept, Gepubliceerd, wijzigingen nog niet gepubliceerd),
  "Overgenomen door …", "Al overgenomen", en de meldingen over een nieuwe versie of een ingetrokken cursus.
- **FR-020**: Klikken op de card MUST doen wat het nu doet: bij een eigen cursus de editor (behalve op titel en
  beschrijving, FR-026), bij een andere cursus het
  cursusvenster met alle informatie. Het cursusvenster MUST de versie en publicatiedatum blijven tonen.
- **FR-021**: De beschrijving MUST op elke card helemaal te lezen zijn, ook bij 1000 tekens; alleen daardoor mag een card hoger
  worden. Verder MUST cards even hoog blijven, met of zonder labels, en op een scherm van 375 px breed
  leesbaar en te bedienen zijn.

**Toegankelijkheid**

- **FR-022**: Alles in deze feature MUST met alleen het toetsenbord te bedienen zijn, met zichtbare focus. Na sluiten van
  een keuze of venster MUST de focus terug op het element staan dat het opende.
- **FR-023**: Overgenomen, mislukt en een gewijzigde beschikbaarheid MUST door een schermlezer worden gemeld. De knop voor
  de beschikbaarheid MUST daarbij de naam van de cursus noemen.
- **FR-024**: De groene status en de beschikbaarheid MUST NOT alleen aan kleur te herkennen zijn, en de tekst MUST goed
  leesbaar contrast hebben (minstens 4,5:1).

### Key Entities

Er komen geen nieuwe gegevens bij.

- **Eigen cursus**: heeft een beschikbaarheid, los van de versies en van het publiceren.
- **Overgenomen cursus**: de koppeling tussen een organisatie en een cursus van een andere organisatie.
- **Eigen kopie**: een eigen cursus op basis van een overgenomen cursus; altijd Privé.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In een usabilitytest met minstens 5 docenten zegt minstens 80% direct na het overnemen, zonder hulp, juist of
  het gelukt is.
- **SC-002**: In die test zegt minstens 80% na de melding bij "Aanpassen" juist dat er een eigen kopie komt.
- **SC-003**: Vanuit het cursusvenster kost overnemen 1 klik.
- **SC-004**: De beschikbaarheid van een eigen cursus op Privé of Publiek zetten kost hooguit 2 klikken als er geen vraag
  nodig is, zonder de cursusbibliotheek te verlaten.
- **SC-005**: Met "minder beweging" aan is er bij het overnemen in 100% van de gevallen geen animatie, en wel de groene
  status.
- **SC-006**: Een mislukte poging om over te nemen toont in 100% van de gevallen een uitleg en nooit de groene status.
- **SC-007**: Op geen enkele card staat nog "Op de Quest", een versienummer of een datum.
- **SC-008**: Geen enkele poging om de beschikbaarheid van een cursus van een andere organisatie of van een eigen kopie te
  wijzigen slaagt.
- **SC-009**: Alle handelingen uit de user stories lukken met alleen het toetsenbord.

## Assumptions

- **"bewerkt …"** is geen label en verdwijnt. Eigen cursussen blijven gesorteerd op laatst bewerkt.
- **Beschikbaarheid bij andere organisaties**: hoe een andere organisatie haar cursus deelt, is nu alleen voor haar
  zichtbaar. Dat blijft zo, net als in de videobibliotheek.
- **Kortere tekst bij aanpassen**: de docent leest daar niet meer dat de kopie geen nieuwe versies van het origineel krijgt,
  dat de VR-brillen de cursus opnieuw downloaden en dat het niet ongedaan te maken is. Dat is een bewuste keuze voor een
  tekst die wel gelezen wordt.
- **Uitleg bij overnemen vervalt**: dat de cursus van de andere organisatie blijft, leest de docent pas bij aanpassen.
- **De groene knop is de bevestiging**: de losse melding "Cursus toegevoegd aan jouw cursussen" vervalt.
- **Rechten**: "eigen" geldt per organisatie, niet per docent. Alle docenten van een organisatie mogen de beschikbaarheid
  van haar cursussen wijzigen, zoals nu.
- Bestaande tests en handleidingen die het oude gedrag noemen, worden bijgewerkt.

**Afhankelijk van**: overnemen (feature 010), eigen kopie (feature 011), de beschikbaarheid in de cursuseditor (feature
020) en op de videocard (feature 023).

**Buiten scope**: de inhoud en vorm van de waarschuwing over publieke cursussen met privévideo's (die blijft zoals nu);
tabbladen, zoeken, filteren en sorteren; de cursuseditor; de
beheeromgeving; de Quest-app.
