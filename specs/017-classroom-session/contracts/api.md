# Contract: docent- en telefoon-API klassikale les

Foutvorm zoals in de rest van de API: `{ "error": { "code": "<english_code>", "message": "<Nederlands>" } }`.
Datums ISO 8601 UTC. Sessie-id: 22 tekens base64url (research R7).

---

## Docent (schoolscherm) — `/api/organisation/class-sessions`

Achter de bestaande CMS-sessie (`requireOrganisation`) en CSRF-header (`X-Requested-With: cms`) voor
schrijfverzoeken. De organisatie komt uit de sessie; een sessie van een andere organisatie → `404
not_found`. Geen cookie of geen geldige sessie → bestaande `401`.

### GET /api/organisation/class-sessions

Lopende sessies van de eigen organisatie (FR-010), nieuwste eerst.

```json
{ "classSessions": [ { "id": "q1Zk…", "code": "482913", "courseName": "Verdrinkingsherkenning",
  "createdAt": "2026-12-09T10:02:11.000Z", "status": "lobby", "participantCount": 4 } ] }
```

### GET /api/organisation/class-sessions/:sessionId

De momentopname voor de docent (zie "Momentopname docent"). **404** als hij niet (meer) bestaat.

### GET /api/organisation/class-sessions/:sessionId/events

SSE-stroom (`text/event-stream`). Direct een `event: state` met de momentopname, daarna bij elke
wijziging (hoogstens elke 250 ms) een nieuwe; elke 15 s `: ping`. Bij het einde een laatste
`event: ended` met de momentopname inclusief `summary`, daarna sluit de server de stroom.
Bestaat de sessie niet (meer): `event: ended` met `{ "summary": null }` en sluiten.

### POST /api/organisation/class-sessions/:sessionId/start

"Les starten" (FR-006). Alleen in `lobby`; anders **409** `class_session_already_started`. **200** momentopname.

### POST /api/organisation/class-sessions/:sessionId/close-voting

"Stemmen sluiten" (FR-012). Alleen als het laatste moment `open` is; anders **409**
`question_not_open` (twee laptops: de tweede klik krijgt dit en het scherm toont gewoon de uitslag).

### PUT /api/organisation/class-sessions/:sessionId/voting-duration

`{ "seconds": 15 | 30 | 45 | 60 }` (FR-014). Andere waarde → **400** `validation_failed`.

### POST /api/organisation/class-sessions/:sessionId/end

"Les beëindigen" na bevestiging (US2-5). **200** met de momentopname inclusief `summary`.

### Momentopname docent

```json
{
  "classSession": {
    "id": "q1Zk…", "code": "482913", "joinUrl": "/join/482913",
    "courseName": "Verdrinkingsherkenning", "status": "started", "revision": 17,
    "serverTime": "2026-12-09T10:15:03.120Z", "votingSeconds": 30,
    "participantCount": 23, "questConnected": true,
    "question": {
      "momentIndex": 2, "text": "Wat doe je eerst?", "feedback": "Eerst alarmeren…",
      "answers": [ { "id": 501, "letter": "A", "text": "Alarm slaan", "isCorrect": true },
                   { "id": 502, "letter": "B", "text": "Meteen erin springen", "isCorrect": false } ],
      "phase": "answered", "closesAt": "…", "votedCount": 21, "eligibleCount": 23,
      "results": [ { "answerId": 501, "count": 15, "percent": 71 }, { "answerId": 502, "count": 6, "percent": 29 } ],
      "playerAnswerId": 501
    },
    "summary": null
  }
}
```

- `isCorrect` en `feedback` staan erin voor het schoolscherm, maar de view toont ze pas als `phase` =
  `answered` (FR-013). *(Het schoolscherm is van de docent, niet van de meespelers.)*
- `results` is `null` zolang `phase` = `open` en als niemand stemde.
- `summary` (alleen na het einde): `[ { "momentIndex": 1, "text": "…", "hasCorrectAnswer": true,
  "percentCorrect": 64, "playerAnswerLetter": "A", "playerCorrect": true } ]`;
  `hasCorrectAnswer: false` = "geen goed antwoord"; anders `percentCorrect: null` = "–" (niemand
  stemde); `playerAnswerLetter: null` = de speler koos niet (verbinding weg).

---

## Telefoon (meespeler) — `/api/class`

Gemount vóór de cookie-sessie en de CSRF-check van het CMS; eigen CSRF-regel: schrijfverzoeken
MUST `X-Requested-With: class` hebben (samen met `SameSite=Strict` tegen cross-site posts). Body
hoogstens 2 kB. Cookie `cls_p` (research R5).

### POST /api/class/join

`{ "code": "482913" }` (spaties worden weggehaald). Zet de cookie (of hergebruikt hem als hij al bij
deze sessie hoort) en geeft `{ "sessionId": "q1Zk…" }`.

| HTTP | Code | Melding (Nederlands) |
|---|---|---|
| 404 | `class_session_not_found` | "Deze les bestaat niet of is afgelopen. Controleer de code." (ook voor een verkeerde vorm) |
| 409 | `class_session_full` | "Deze les is vol." |
| 429 | `too_many_attempts` | "Te veel pogingen. Probeer het over een minuut opnieuw." |

### GET /api/class/sessions/:sessionId/events

SSE-stroom met `event: state` (momentopname meespeler) en aan het eind `event: ended`. Zonder
geldige cookie voor deze sessie: `event: ended` met `{ "reason": "not_joined" }` → de pagina gaat
terug naar het code-scherm.

### POST /api/class/sessions/:sessionId/votes

`{ "answerId": 501 }`. **201** `{ "answerId": 501 }`.

| HTTP | Code | Wanneer |
|---|---|---|
| 401 | `not_joined` | geen of verkeerde cookie |
| 409 | `already_voted` | tweede stem in hetzelfde moment (FR-023) |
| 409 | `question_not_open` | geen open vraagmoment |
| 422 | `invalid_answer` | antwoord hoort niet bij de vraag |
| 410 | `class_session_ended` | sessie voorbij |
| 429 | `too_many_attempts` | limiet (research R10) |

### Momentopname meespeler

```json
{
  "state": {
    "status": "started", "serverTime": "…",
    "question": {
      "momentIndex": 2, "phase": "closed", "closesAt": "…",
      "answers": [ { "id": 501, "letter": "A", "text": "Alarm slaan" }, { "id": 502, "letter": "B", "text": "Meteen erin springen" } ],
      "myAnswerId": 502,
      "results": [ { "answerId": 501, "percent": 71 }, { "answerId": 502, "percent": 29 } ],
      "correctAnswerIds": null, "playerAnswerId": null, "feedback": null
    }
  }
}
```

- `question` is `null` als er geen vraagmoment is of het laatste al `answered` is en 10 s oud
  ("Kijk mee…").
- Tijdens `open`: geen `results`, geen aantallen (R12).
- `correctAnswerIds`, `playerAnswerId` en `feedback` alleen als `phase` = `answered` (FR-021).
- Geen aantal meespelers, geen vraagtekst-volgorde van anderen, niets over andere telefoons.
