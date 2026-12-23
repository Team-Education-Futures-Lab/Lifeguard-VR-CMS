# UI-contract: Sidebar en blokken van de cursuseditor

> **Gewijzigd in spec 023** ([../../023-video-library-cards/contracts/ui.md](../../023-video-library-cards/contracts/ui.md)):
> de editor heeft geen eigen uploadafhandeling meer (`uploadFlow.js` is weg); de knop in §5 opent hetzelfde venster en
> dezelfde voortgang als de videobibliotheek (§4, §7). Met een open sidebar staat de voortgang links ervan.

**Feature**: [../spec.md](../spec.md) | **Research**: [../research.md](../research.md)

Er is geen API-contract: routes en gegevens blijven gelijk. Alleen vier foutteksten van de server veranderen (§ 7).

## 1. Bloktypes

`BlockTypeIcon` toont een gekleurd rondje met icoon, zonder eigen naam voor schermlezers. De naam van het type staat er als tekst
bij of zit in de toegankelijke naam van het element eromheen. Kleuren en iconen: research R2.

## 2. Sidebar

Van boven naar beneden:

1. Kop: `BlockTypeIcon`, "Videoblok" of "Vraagblok", en de knop "Sluiten".
2. Melding met open punten (`step-issues`), alleen als die er zijn.
3. Vinkje "Startonderdeel" (`start`).
4. Videoblok: video, daarna "Daarna". Vraagblok: vraag, daarna antwoorden.
5. "Verwijderen" (`remove-step`), rechtsonder achter de bestaande lijn.

De sidebar houdt onderaan ruimte vrij, zodat de uploadknop rechtsonder "Verwijderen" niet bedekt.

## 3. Antwoorden

| Onderdeel | Goed | Fout |
|---|---|---|
| Regel (`answer-row`, `data-correct`) | groene rand en zachtgroene achtergrond | rode rand en zachtrode achtergrond |
| Teken naast de radio | vinkje, `--ok` | kruisje, `--err` |
| Radio | aan | uit |
| Naam van de radio | "Antwoord A is goed" | "Antwoord B is goed" |

- Er staat geen uitleg boven de antwoorden (besluit 2026-12-23: het spreekt voor zich).
- De radio krijgt de tooltip "Dit is het goede antwoord" of "Maak dit het goede antwoord".
- Het teken is geen knop en is verborgen voor schermlezers; de radio meldt de toestand.
- Het veld van het antwoord, de verwijderknop en het "Gaat naar"-menu staan binnen de gekleurde regel. Verwijderen houdt
  zijn naam "Antwoord A verwijderen", zodat het kruisje van een fout antwoord daar niet mee verward wordt; de knop krijgt een
  prullenbakicoon.

## 4. "Gaat naar"-menu (`BlockSelect`)

| Onderdeel | Eis |
|---|---|
| Knop | minstens 40 px hoog; icoon, naam en pijl naar beneden; `aria-haspopup="listbox"`, `aria-expanded` |
| Naam van de knop | "Daarna: …" of "Na antwoord A: …", met bloktype en volledige naam van de keuze |
| Lijst | `role="listbox"`, hoogstens 320 px hoog, scrolt zelf |
| Regel | `role="option"`, minstens 40 px hoog, `aria-selected`; naam "Videoblok: …" of "Vraagblok: …"; `title` met de volledige naam |
| Eerste regel | "Geen volgend onderdeel", zonder blokicoon |
| Geen keuze gemaakt | de knop toont "Geen volgend onderdeel" in een rustige kleur |

| Toets | Werking |
|---|---|
| Enter, spatie, pijl omlaag op de knop | opent; focus op de gekozen regel |
| Pijlen, Home, End | andere regel |
| Letter of begin van een naam | naar de volgende naam die zo begint |
| Enter, spatie op een regel | kiest, sluit, focus op de knop |
| Escape | sluit zonder wijziging, focus op de knop; de sidebar blijft open |
| Tab, klik ernaast | sluit zonder wijziging |

`data-test`: `next` en `target` op de knop, `block-option` op een regel met `data-value` (leeg bij geen onderdeel).

## 5. Video kiezen en uploaden

- Eén regel met het zoekveld en rechts daarvan een vierkante knop met icoon `upload`, `title` en `aria-label` "Video uploaden",
  `data-test="upload-video"`. Zonder zoekveld (geen video's, nog aan het laden of een laadfout) staat de knop alleen.
- De knop opent de bestandskiezer (`.mp4`, meerdere bestanden), daarna het bestaande uploadvenster. De focus gaat dat venster in,
  blijft erbinnen en gaat bij sluiten terug.
- Uploads staan boven de video's in de lijst (`upload-row`, `data-state`), ook bij een zoekterm. Toestanden en acties:
  [data-model.md](../data-model.md).
- De voortgangsbalk heeft `role="progressbar"` met waarde en de naam van de video. Alleen een andere toestand wordt voorgelezen,
  niet elk percentage.
- Bij een onderbroken upload staat `ResumeNotice` boven de lijst, met dezelfde tekst en knop "Verwijderen". In de smalle sidebar
  staat de knop onder de tekst.
- Lege lijst zonder uploads: "Nog geen video's. Upload er een met de knop hierboven."
- Lukt opnieuw laden na een upload niet, dan blijft de oude lijst staan met "De nieuwe video kon niet worden geladen." en
  "Opnieuw".
- Lukt het ophalen van de uploadinstellingen niet, dan komt er een korte melding: "Uploaden lukt nu niet. Probeer het later
  opnieuw." De videobibliotheek zelf verandert niet.

## 6. Canvas

- Knoppen linksonder: "Videoblok" en "Vraagblok", elk met het plusicoon ervoor (`add-video`, `add-question`).
- Videoblok: `BlockTypeIcon` en "Videoblok" over de miniatuur, hoogte gelijk aan nu.
- Vraagblok: `BlockTypeIcon` en "Vraagblok" bovenaan; het goede antwoord heeft een groene rand en het vinkje (`data-correct`).
- Cirkel met plusje (`plus`): alleen zonder uitgaande verbinding. De onderrand blijft een verbindingspunt; de lijn begint op de rand van het blok.
- Een videoblok is even breed als een vraagblok (240 px).
- Keuzemenu (`connect-menu`): "Nieuw videoblok" (`new-video`), "Nieuw vraagblok" (`new-question`) met `BlockTypeIcon`, en
  "Verbinding weghalen" (`remove-connection`) als er een verbinding is. Pijlen omhoog en omlaag wisselen van keuze.
- Een blok heeft de naam "Videoblok: …" of "Vraagblok: …". Tab gaat naar een blok, Enter of spatie opent de sidebar.
- Een muisbeweging van hoogstens 5 pixels tijdens een klik telt als klik.
- Met een open venster doen Escape, Delete, Backspace en Ctrl+Z niets op het canvas. Delete en Backspace doen ook niets met de
  focus in de sidebar.

## 7. Teksten

| Plek | Oud | Nieuw |
|---|---|---|
| Sidebar, kop | Video-onderdeel / Vraag | Videoblok / Vraagblok |
| Canvas, linksonder | Video / Vraag | Videoblok / Vraagblok |
| Keuzemenu | Nieuw video-onderdeel / Nieuwe vraag | Nieuw videoblok / Nieuw vraagblok |
| Nog te doen, groep | Video-onderdelen zonder video | Videoblokken zonder video |
| Nog te doen, regel | Vraag: … | Vraagblok: … |
| "Daarna" en "Gaat naar" | Geen volgend onderdeel (einde) / Gaat naar… (geen volgend onderdeel) | Geen volgend onderdeel |
| Server | Kies een video- of vraag-onderdeel. | Kies een videoblok of vraagblok. |
| Server | Een video-onderdeel heeft geen vraag, antwoorden of feedback. | Een videoblok heeft geen vraag, antwoorden of feedback. |
| Server | Een vraag-onderdeel heeft geen video. | Een vraagblok heeft geen video. |
| Server | Een video-onderdeel kan niet naar zichzelf wijzen. | Een videoblok kan niet naar zichzelf wijzen. |

Boven het menu onder een antwoord staat het zichtbare label "Gaat naar".
