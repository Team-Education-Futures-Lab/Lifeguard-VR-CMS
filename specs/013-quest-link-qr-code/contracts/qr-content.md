# Contract: inhoud van de QR-code bij "Quest koppelen"

**Feature**: `specs/013-quest-link-qr-code` (FR-002) | **Afnemer**: de Quest-app (eigen spec in de
Quest-app-repo) | **Status**: vastgesteld 2026-12-02

Dit is het enige nieuwe koppelvlak tussen CMS en Quest-app. Het API-contract
[`specs/007-quest-api/contracts/quest-api.md`](../../007-quest-api/contracts/quest-api.md) verandert
niet.

## Inhoud

```text
LIFEGUARDVR:<koppelcode>
```

- `LIFEGUARDVR:` is een vast voorvoegsel: hoofdletters, met de dubbele punt, zonder spaties.
- `<koppelcode>` is de koppelcode van de organisatie zoals het CMS hem toont: precies 8 tekens uit
  `0123456789ABCDEFGHJKMNPQRSTVWXYZ` (geen `I`, `L`, `O`, `U`), hoofdletters.
- Totaal precies 20 tekens. Geen spaties, regeleinde, URL of andere tekens ervoor of erna.

Voorbeeld: `LIFEGUARDVR:QZ7K2M9X`

## Vorm van de QR-code (informatief)

QR Code model 2, versie 1 (21×21 vakjes), foutcorrectie M, alfanumerieke modus, zwart op wit met een
witte rand van 4 vakjes. De app hoeft hier niet op te rekenen; een standaard QR-lezer leest hem.

## Wat de Quest-app doet (afspraak, uitgewerkt in de Quest-app-spec)

1. Begint de gelezen tekst niet precies met `LIFEGUARDVR:`, dan negeert de app hem (of meldt dat het
   geen koppelcode van LifeGuard VR is) en scant verder.
2. Anders haalt de app de tekst na het voorvoegsel eruit en stuurt die als `linkCode` naar
   `POST /link`, precies zoals na intypen. De server trimt en zet in hoofdletters (spec 007); de
   app hoeft de vorm niet zelf te controleren, maar mag dat wel.
3. Antwoorden en fouten van `POST /link` zijn ongewijzigd (`200`, `401 invalid_link_code`).

## Wijzigen

Dit formaat wijzigt alleen samen met de Quest-app-spec. Een oude app-versie moet blijven werken met
een nieuwe CMS-versie, dus een wijziging is in de praktijk een nieuw voorvoegsel dat de app naast het
oude accepteert.
