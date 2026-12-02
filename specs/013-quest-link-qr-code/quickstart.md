# Quickstart: QR-code en uitleg bij "Quest koppelen"

**Feature**: `specs/013-quest-link-qr-code` | Validatiegids; geen implementatiecode.

## Vooraf

- De lokale stack draait (database en API) zoals in de README; de frontend via `npm run dev` in
  `frontend/`, of de hele Docker-stack (`docker compose up -d --build`).
- Een organisatie-account om in te loggen.
- Een QR-lezer: de camera-app van een telefoon is genoeg voor Q1–Q4.
- Voor Q7: een Quest 3 of 3S met de Quest-app-versie die "QR-code scannen" heeft.

## Automatische tests

```powershell
cd frontend; npm test
```

Verwacht: de nieuwe tests voor `QuestLinkQr` en `QuestLinkView` slagen, met o.a. 21 vakjes voor
`LIFEGUARDVR:QZ7K2M9X`, een nieuwe QR-code na vernieuwen, geen QR-code bij een laadfout en de
foutmelding als de QR-code niet gemaakt kan worden. `npm run lint` en `npm audit` in `frontend/` zijn
schoon.

## Handmatige scenario's

| # | Stap | Verwacht | Spec |
|---|---|---|---|
| Q1 | Log in als organisatie en open "Quest koppelen" | Uitleg bovenaan; code met daarnaast (of eronder) een zwart-witte QR-code met witte rand | FR-001, FR-007 |
| Q2 | Scan de QR-code met een telefoon | Tekst is precies `LIFEGUARDVR:` + de code op de pagina, 20 tekens, geen link | FR-002, SC-001 |
| Q3 | Kies "Nieuwe koppelcode maken" en bevestig; scan opnieuw | Code en QR-code tonen direct de nieuwe code, zonder herladen | FR-004, SC-001 |
| Q4 | Zet in de devtools het netwerk "Offline" en laat de vernieuwing mislukken | Foutmelding; oude code en QR-code van de oude code blijven staan | FR-004 |
| Q5 | Laat het laden van de code mislukken (API stoppen, pagina herladen) | Uitleg blijft; foutmelding; geen QR-code | FR-006, FR-009 |
| Q6 | Open de netwerkweergave, herlaad de pagina en vernieuw de code | Alleen verzoeken naar het CMS zelf; de koppelcode staat in geen enkele URL; niets in de console met de code | FR-003, SC-004 |
| Q7 | Met de Quest-app: scan de QR-code van een laptopscherm (13–16", standaardzoom) op 30, 45 en 60 cm, 10× per afstand | ≥ 9 van 10 per afstand binnen 5 s gekoppeld | SC-002, SC-003 |
| Q8 | Maak het venster smal (≈ 400 px) | QR-code onder de code, vierkant en helemaal zichtbaar | Edge cases |
| Q9 | Bouw de productieversie (`npm run build`, of de Docker-stack) en open de pagina | Uitleg en QR-code staan er ook hier (geen schakelaar) | FR-013 |
| Q10 | Laat iemand die nog nooit gekoppeld heeft de uitleg lezen | Kan zeggen wat koppelen doet en welke manier op de eigen bril werkt | SC-005 |

## Productie (FR-013)

Geen schakelaar: wat op `main` staat, gaat met de volgende release mee. Test Q7 samen met de
Quest-app zodra die kan scannen.
