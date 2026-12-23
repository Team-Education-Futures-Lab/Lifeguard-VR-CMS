# Quickstart: Kleine verbeteringen na de gebruikerstest

**Contract**: [contracts/ui.md](contracts/ui.md) | **Data**: [data-model.md](data-model.md)

## Voorbereiding

- De omgeving draait zoals in `README.md`, met een beheerder en een organisatie.
- De organisatie heeft een cursus die vóór deze wijziging is gemaakt en het voorbeeld nog bevat.

## Automatische tests

```powershell
npm --prefix frontend test
```

```powershell
npm --prefix frontend run lint
```

```powershell
npm --prefix backend test
```

```powershell
npm --prefix e2e run test:local
```

Verwacht: alles slaagt. De nieuwe e2e-tests komen in `e2e/tests/025-usability-improvements/`, één bestand per onderdeel.

## Handmatige controle

**Quest koppelen (US1)**

| # | Doe dit | Verwacht |
|---|---------|----------|
| 1 | Open de pagina in een venster van 1366 × 650 | QR-code, koppelcode en hele uitleg in beeld zonder scrollen |
| 2 | Maak het venster 1023 en daarna 375 px breed | Onder elkaar: QR-code, koppelcode, uitleg; niets valt buiten beeld |
| 3 | Lees alles, ook de castuitleg | Scannen is stap 1; nergens "CMS"; geen "Kopiëren" |
| 4 | Kies "Nieuwe koppelcode maken", eerst "Annuleren", dan bevestigen | Eerst verandert niets; daarna tonen code en QR-code de nieuwe code |
| 5 | Klik bij "Klassikale les" op de link over het beeld van de bril | De castuitleg is open en in beeld |
| 6 | Zet het netwerk uit en herlaad via het menu | Foutmelding links; de uitleg blijft staan |
| 7 | Scan de QR-code met een Quest 3 van 30–60 cm | De Quest is gekoppeld |

**Nieuwe cursus (US2)**

| # | Doe dit | Verwacht |
|---|---------|----------|
| 8 | Maak een nieuwe cursus | Leeg canvas met de hint |
| 9 | Klik in de hint op "+ Videoblok" | Blok met "Start"; hint weg, net als met de knop linksonder |
| 10 | Verwijder het blok en maak dat ongedaan | Hint terug, daarna weer weg |
| 11 | Open de oude cursus met het voorbeeld | Niets veranderd |

**Inlogscherm (US3)**

| # | Doe dit | Verwacht |
|---|---------|----------|
| 12 | Open het inlogscherm, ook op 375 px | Geen tip over accounts; "Inloggen" valt het meest op |
| 13 | Klik op "Beheerder? Log hier in" | De bestaande beheerderslogin, met "Organisatie? Log hier in" om terug te gaan |
| 14 | Log in als organisatie met Enter, en als beheerder | Werkt zoals altijd |

**Organisatie (US4)**

| # | Doe dit | Verwacht |
|---|---------|----------|
| 15 | Typ bij een nieuwe organisatie een te kort wachtwoord, toon het en kies "Aanmaken" | Foutmelding; het wachtwoord blijft staan en zichtbaar |
| 16 | Verbeter het en kies "Aanmaken" | Aangemaakt; de waarschuwing stond boven de knop |
| 17 | Open een bestaande organisatie en klik op het oogje | Leeg veld; het oude wachtwoord is nergens te zien |
| 18 | Stel een nieuw wachtwoord in terwijl het zichtbaar is | Daarna is het veld leeg en verborgen |
| 19 | Bekijk "Organisatie wijzigen" | Waarschuwing boven "Opslaan" en boven "Wachtwoord instellen" |
| 20 | Doe 15 met alleen het toetsenbord | Het oogje werkt en verstuurt het formulier niet |

**Bovenbalk**

| # | Doe dit | Verwacht |
|---|---------|----------|
| 21 | Kies bij "Huisstijl" een felle hoofdkleur | De balk heeft de tweede kleur; het logo en het actieve item staan op een schuin vlak in de hoofdkleur; "Uitloggen" blijft wit |

SC-002, SC-004, SC-006 en SC-007 vragen een nieuwe gebruikerstest; die valt buiten deze controle.
