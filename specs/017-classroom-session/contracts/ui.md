# Contract: schermen klassikale les

Teksten staan letterlijk zoals ze op het scherm komen (Nederlands, eenvoudige taal, NFR-03).
Antwoordkleuren en letters zijn op schoolscherm en telefoon gelijk; kleur is nooit de enige
aanwijzing:

| Letter | Kleur | Vorm (naast de letter) |
|---|---|---|
| A | rood `#D62828` | driehoek |
| B | blauw `#1D4ED8` | ruit |
| C | geel `#E9A800` (donkere tekst) | cirkel |
| D | groen `#15803D` | vierkant |

Witte tekst op A, B en D en donkere tekst op C halen een contrast van minstens 4,5:1.

---

## Menu (organisatie)

Nieuw menu-item **"Klassikale les"** (route `/classroom`), tussen "Videobibliotheek" en "Huisstijl";
ook in het smalle menu.

## `/classroom` — lijst

- Titel "Klassikale les".
- Geen lopende sessie: "Er loopt nu geen klassikale les. Start een les op de bril: kies bij een
  cursus **Klassikaal spelen**." Plus een link "Hoe krijg ik het beeld van de bril op het scherm?"
  naar `/quest#casten`.
- Precies één lopende sessie: direct door naar `/classroom/:sessionId`.
- Meer: kaarten met cursusnaam, "Gestart om 10:02", "Code 482 913", aantal meespelers, knop "Openen".
  Uitleg: "Zie je meer lessen? Kies de les met de code die in de bril staat."
- De lijst ververst elke 5 s.

## `/classroom/:sessionId` — schoolscherm

Altijd: cursusnaam bovenaan, knop "Schermvullend" (Fullscreen API), knop "Les beëindigen" (klein,
rechtsboven, met bevestiging "Wil je de les beëindigen? Meespelers kunnen daarna niet meer stemmen."
→ "Les beëindigen" / "Annuleren"), stemtijd-keuze "Stemtijd: 15 · 30 · 45 · 60 sec".

Groot genoeg voor achter in de klas: vraagtekst ≥ 40 px, sessiecode ≥ 28 px (terugval naast de QR-code), op een 1920×1080-scherm.

Melding als `questConnected` = false: gele balk "De bril heeft geen verbinding. De les gaat verder
zodra de bril weer verbonden is."

### Wachtruimte (`status = lobby`)
- QR-code (≈ 50% van de schermhoogte) met `https://<host>/join/<code>`: scannen is de hoofdweg.
- Groot: "**Scan de QR-code met je telefoon om mee te doen**".
- Kleiner eronder, als terugval: "Lukt scannen niet? Ga naar **<host>/join** en typ de code **482 913**".
- "**12** meespelers doen mee" (live).
- Grote knop **"Les starten"**. Uitleg eronder: "De cursus in de bril begint als je op Les starten
  drukt."

### Les loopt, geen vraag open
- "Kijk mee op het scherm." + teller meespelers + kleine QR-code en code in de hoek (laatkomers).
- Als er net een vraag beantwoord is (`answered`): de uitslag blijft staan tot de volgende vraag.

### Vraag open (`phase = open`)
- Vraagtekst, de 2–4 antwoorden als gekleurde vlakken (letter, vorm, tekst).
- Aflopende timer ("0:24") op basis van de serverklok.
- "**12 van 20** hebben gestemd"; als iedereen gestemd heeft: "Iedereen heeft gestemd".
- "De speler wacht tot de stemming sluit." (FR-012)
- Knop **"Stemmen sluiten"**.
- Geen tussenstand.

### Gesloten (`phase = closed`)
- Per antwoord een balk met percentage en aantal ("71% · 15 stemmen").
- Niemand gestemd: "Niemand heeft gestemd."
- "De speler kiest nu een antwoord in de bril."

### Beantwoord (`phase = answered`)
- Zelfde balken; de goede antwoorden met een vinkje en "Goed"; het antwoord van de speler met
  "Gekozen door de speler".
- Feedback van de vraag (als die er is) in een kader.

### Afgelopen (`event: ended`)
- Titel "Overzicht van de les".
- Tabel: "Vraag" · "Klas goed" (bijv. "64%", "–" of "geen goed antwoord") · "Speler" ("A · goed" /
  "B · fout" / "–").
- Onder de tabel: "Dit overzicht wordt niet bewaard. Als je deze pagina sluit, is het weg."
- Opent de docent de pagina pas na het einde: "Deze les is afgelopen." + link naar `/classroom`.

---

## `/join` en `/join/<code>` — telefoonpagina (aparte ingang `join.html`)

Kop: logo LifeGuard VR (klein). Onderaan klein: "Meedoen is anoniem. We bewaren niets van jou."

| Toestand | Inhoud |
|---|---|
| Code invoeren (`/join` zonder code, of code fout) | "Typ de code van het scherm" · veld (6 cijfers, `inputmode="numeric"`, `autocomplete="off"`) · knop "Meedoen" · foutmelding uit contracts/api.md |
| Bezig | "Verbinding maken…" |
| Wachtruimte | "Je doet mee!" · "Wacht tot de les begint…" |
| Geen vraag | "Kijk mee…" (kijk naar het scherm) |
| Vraag open, nog niet gestemd | 2–4 knoppen die samen het scherm vullen (2 → onder elkaar, 3–4 → raster 2×2), elk letter + vorm + antwoordtekst; kleine timer bovenaan |
| Gestemd | gekozen knop groot, andere grijs en niet te kiezen · "Je stem is ontvangen" |
| Gesloten | percentages per antwoord; eigen keuze gemarkeerd · "De speler kiest nu…" |
| Beantwoord | goed antwoord ✓ · "De speler koos B" · eigen resultaat: "Jij had het goed!" / "Helaas, dat was niet goed." (of niets als je niet stemde) · feedback |
| Les vol | "Deze les is vol." |
| Afgelopen | "De les is afgelopen. Bedankt voor het meedoen!" |
| Verbinding weg | balk "Verbinding maken…" boven de huidige toestand; een stem die niet aankwam, wordt niet als ontvangen getoond |

Een stem wordt pas als "ontvangen" getoond na `201`. Bij `409 already_voted` toont de pagina de
eerder ontvangen keuze (uit de volgende momentopname).

---

## "Quest koppelen" — uitklapblok (`id="casten"`)

**Beeld van de Quest op het schoolscherm** (dicht als standaard; open als de URL `#casten` heeft)

> Wil de klas zien wat de speler in de bril ziet? Gebruik dan de castfunctie van de Quest. Daar
> hoeft in het CMS niets voor ingesteld te worden.
>
> **Naar een tv of Chromecast**
> 1. Zorg dat de Quest en de tv of Chromecast op hetzelfde wifi-netwerk zitten.
> 2. Druk op de Quest op de Meta-knop van de rechtercontroller om het menu te openen.
> 3. Kies **Casten** (Cast) en kies de tv of Chromecast.
>
> **Naar de laptop aan het digibord**
> 1. Open op de laptop in Chrome of Edge de [castpagina van Meta](https://www.oculus.com/casting)
>    en log in met hetzelfde Meta-account als de Quest.
> 2. Kies op de Quest **Casten** en daarna **Computer**.
> 3. Zet het venster op de laptop schermvullend.
>
> **Lukt het niet?**
> - Schoolwifi blokkeert casten vaak. Zet dan de hotspot van een telefoon aan en verbind de Quest en
>   de laptop allebei met die hotspot.
> - Of sluit de Quest met een USB-kabel aan op de laptop en cast via de kabel.
> - Voor de klassikale les zelf hebben de Quest, de laptop en de telefoons wel internet nodig.

De menunamen worden bij de bouw met een echte Quest (Horizon OS) gecontroleerd en zo nodig aangepast.
