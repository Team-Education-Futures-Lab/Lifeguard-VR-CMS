# UI-contract: Kleine verbeteringen na de gebruikerstest

**Feature**: [../spec.md](../spec.md) | **Research**: [../research.md](../research.md)

Namen tussen haakjes zijn `data-test`-namen. Bestaande namen blijven waar het onderdeel blijft.

## 1. API

Geen nieuwe routes en geen andere velden. Eén verschil: `POST /api/organisation/courses` geeft `201` met `steps: []`
in plaats van drie onderdelen.

## 2. Quest koppelen

Volgorde in de HTML, en dus ook op een smal scherm:

1. Kaart met de code (`quest-code`): QR-code, koppelcode, "Met deze code log je niet in op deze website.", eventuele fout
   bij vernieuwen, "Nieuwe koppelcode maken".
2. Kaart met de uitleg (`quest-explanation`).
3. Castuitleg (`#casten`).

- Vanaf 1024 px staan 1 en 2 naast elkaar; 3 staat eronder over de volle breedte.
- De koppelcode houdt `aria-label="Koppelcode"` en is met één klik te selecteren. Er is geen knop "Kopiëren".
- Tijdens het laden is de plek van de QR-code even hoog als de QR-code. Bij een laadfout staat daar alleen de foutmelding.

**Uitleg**:

> **Wat is koppelen?**
> Als je een Quest koppelt, hoort de bril daarna bij jullie organisatie. De bril kan dan jullie cursussen downloaden.
>
> **Zo koppel je een Quest**
> 1. Open op de bril de app LifeGuard VR, kies **QR-code scannen** en houd de bril voor dit scherm, tot de QR-code goed in
>    beeld is.
> 2. Lukt scannen niet? Typ dan de koppelcode in op de bril.
>
> Scannen kan alleen op een Quest 3 of Quest 3S. De code intypen werkt altijd, ook op een Quest 2.

**Castuitleg**: "Daar hoeft in het CMS niets voor ingesteld te worden." wordt "Daar hoef je op deze website niets voor in te
stellen." Eindigt het adres op `#casten`, dan is het blok open en in beeld.

## 3. Leeg canvas in de editor

- Midden op het canvas (`canvas-hint`): "Begin met **+ Videoblok** of **+ Vraagblok**."
- Alleen als de cursus geen blokken heeft. Vangt geen klikken op en ligt niet over de knoppen onderaan.

## 4. Inlogscherm voor organisaties

- Onder de titel (`login-tip`): "Je logt in met het account van je organisatie. Dat is één account voor de hele organisatie."
- Een melding als "Je sessie is verlopen" staat boven de tip.
- Onder "Inloggen" en "Wachtwoord vergeten?": knop (`admin-login-link`) met icoon `admin` en "Beheerder? Log hier in", over de
  volle breedte, wit met een rand. Opent `/admin/login`.

## 5. Formulier voor een organisatie

**Wachtwoordveld** (`PasswordInput`), bij "Wachtwoord" en "Nieuw wachtwoord":

| Toestand | Veld | Oogje (`password-toggle`) |
|---|---|---|
| verborgen (begin) | `type="password"` | icoon `eye`, "Wachtwoord tonen", `aria-pressed="false"` |
| zichtbaar | `type="text"` | icoon `eyeoff`, "Wachtwoord verbergen", `aria-pressed="true"` |

De bestaande id's, `autocomplete="new-password"` en de rode rand bij een fout blijven. Het oogje is `type="button"`.
De hint is op beide plekken "Minimaal 10 tekens."

**Waarschuwing** (`handover-warning`): icoon `alert` en "Geef de organisatiecode en het wachtwoord zelf door aan de
organisatie." Rode rand, lichtrode achtergrond, donkere tekst.

| Scherm | Direct boven |
|---|---|
| Nieuwe organisatie | "Aanmaken" |
| Organisatie wijzigen | "Opslaan" en ook "Wachtwoord instellen" |
