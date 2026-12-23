# UI-contract: Verbeteringen na de handmatige controle, deel 2

**Feature**: [../spec.md](../spec.md) | **Research**: [../research.md](../research.md) | **API**: [api.md](api.md)

Namen tussen haakjes zijn `data-test`-namen. Bestaande namen blijven, tenzij hier staat dat het onderdeel vervalt.

## 1. Takenlijst in de zijbalk (US1)

De lijst (`step-issues`) staat bovenaan, zoals nu. Elke regel is een `step-task` met `data-done="true"` of `"false"`.

| Toestand | Teken | Tekst | Voor schermlezers |
|---|---|---|---|
| Open | bolletje, oranje of rood | "Vul de vraag in" | de tekst |
| Opgelost | groen vinkje | dezelfde tekst, doorgestreept | "Opgelost: Vul de vraag in" |

- Teken en tekst staan in twee vaste kolommen, dus een regel wordt nooit hoger of lager.
- Is alles opgelost, dan blijft de lijst staan. Had het blok bij het openen geen taken, dan is er geen lijst.
- Wanneer de lijst vernieuwt, staat in [data-model.md](../data-model.md).

## 2. Publiceerknop (US2)

Teksten en kleuren blijven gelijk. Een verplaatsing of "Canvas ordenen" verandert de knop niet; "Opslaan" wordt wel groen, zoals nu.

## 3. Al een eigen kopie (US3)

**Kaart in "Publieke cursussen"** (`has-copy-label`): kopie-icoon en "Al een eigen kopie", wit op een oranjebruin vlak (`--todo`), op de plek
van "Al overgenomen". De twee staan nooit samen op een kaart.

**Venster van de cursus** (`has-copy-notice`; `has-copy-hint` vervalt): een vlak met icoon, onderaan bij de knoppen, over de volle breedte en
boven "Toevoegen aan mijn organisatie":

> **Jullie hebben al een aangepaste kopie van deze cursus.** Neem je hem opnieuw over, dan komt de oorspronkelijke cursus erbij. Jullie
> kopie verandert niet.

- De overneemknop verwijst ernaar met `aria-describedby`.
- Mislukt het overnemen, dan staat de fout (`add-error`) tussen de melding en de knop.
- Na overnemen in dit venster is de melding onzichtbaar, ook voor schermlezers. Haar plek blijft, zodat de knop niet verspringt.

De teksten zijn voorstellen; de gebruiker beoordeelt ze bij het laten zien.

## 4. Herkomst (US4)

| Plek | Zichtbaar | Tooltip | Voor schermlezers |
|---|---|---|---|
| Publieke cursus, kaart (`shared-by`) | wereldbol, "Brandweer Noord" | "Brandweer Noord" | "Gedeeld door Brandweer Noord. Alleen cursussen van deze organisatie tonen." |
| Publieke cursus, venster (`library-origin`, `owner`) | wereldbol, "Brandweer Noord" | "Brandweer Noord" | hetzelfde |
| Overgenomen cursus, kaart (`taken-over-pill`) | link, "Brandweer Noord" | "Brandweer Noord" | "Overgenomen van Brandweer Noord. Alleen cursussen van deze organisatie tonen." |
| Overgenomen cursus, venster (`taken-over-pill`) | link, "Brandweer Noord" | "Brandweer Noord" | "Overgenomen van Brandweer Noord" |
| Eigen kopie, kaart (`based-on`) | kopie, "Brandweer Noord" | "Brandweer Noord" | "Gebaseerd op een cursus van Brandweer Noord" |
| Eigen kopie, titelmenu (`course-menu-origin`) | kopie, "Brandweer Noord" | "Brandweer Noord" | "Gebaseerd op een cursus van Brandweer Noord" |

- De genoemde `data-test`-namen staan op de zichtbare naam, behalve `library-origin`, dat om het hele label staat.
- Klikken op de naam filtert bij de eerste drie regels, zoals nu. De andere drie zijn niet aan te klikken.
- Een te lange naam eindigt op "…". Icoon en 360°/Plat blijven zichtbaar.

## 5. Uitleg bij een kopie op Privé (US5)

Op de kaart van een kopie en in de bovenbalk van de editor. De tekst (`quick-tooltip`) blijft: "Een aangepaste cursus is alleen voor jouw
organisatie en kan niet gedeeld worden."

| Bediening | Doet |
|---|---|
| Aanwijzen | uitleg binnen 0,2 seconde |
| Focus met Tab | uitleg meteen; weg bij de volgende Tab |
| Klik, tik, Enter, spatie | geen menu; de uitleg staat er of blijft staan |
| Muis van de knop naar de uitleg | de uitleg blijft staan |
| Escape | alleen de uitleg sluit |
| Klik of tik ernaast | de uitleg sluit |

De uitleg staat onder de knop, of erboven als daar geen plek is, en altijd helemaal in beeld. De knop heeft geen `title` meer. De knop bij
andere cursussen en bij video's verandert niet.

## 6. Titelknop en titelmenu (US6)

- Titelknop (`course-menu`): titel en pijltje, zonder potlood en zonder ruimte ervoor. Het lichte vlak bij aanwijzen, de focuslijn, de tooltip
  en de naam voor schermlezers blijven.
- Titelmenu (`course-menu-panel`), van boven naar beneden: titel, beschrijving, opslagmelding, versie, herkomst bij een kopie, en "Cursus
  verwijderen". `availability-button` komt er niet meer in voor.
- De enige `availability-button` van de editor staat in de bovenbalk.

## 7. "Gaat naar" (US7)

- Het eigen blok (`block-option`) staat als laatste, na alle andere blokken.
- Tooltip op die regel: "Dit is hetzelfde blok". Voor schermlezers: "Vraagblok: [vraag]. Dit is hetzelfde blok".
- Pijltjes, Home, End en typen werken zoals nu.
