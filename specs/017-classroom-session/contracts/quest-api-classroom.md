# Contract (voorstel): Quest-API v1 — klassikale les

**Status**: voorstel van de CMS-kant (spec 017). Wordt pas in
`specs/007-quest-api/contracts/quest-api.md` opgenomen na afstemming met de Quest-app (spec 017,
Beslissingen 5). Het is een **toevoeging binnen v1**: bestaande endpoints en velden veranderen niet.

Basis-URL, authenticatie (`Authorization: Bearer <koppelcode>`), foutvorm en datumformaat zijn
gelijk aan `quest-api.md`. `401 relink_required` geldt voor elk endpoint hieronder.

Sessie-id's zijn tekst (22 tekens, `[A-Za-z0-9_-]`); een id met een andere vorm geeft `404 not_found`.
Een sessie van een andere organisatie geeft ook `404 not_found`.

## Nieuwe foutcodes

| Code | HTTP | Wanneer | Wat moet de app doen |
|---|---|---|---|
| `class_session_ended` | 410 | De sessie bestaat niet meer (beëindigd, verlopen, server herstart) | Stoppen met de klassikale les en de cursus gewoon verder spelen (FR-035) |
| `class_session_not_started` | 409 | Vraag openen in de wachtruimte | Wachten tot `status` = `started` |
| `question_not_open` | 409 | Antwoord van de speler terwijl er geen vraagmoment is, of al doorgegeven | Negeren en verder spelen |
| `invalid_question` | 422 | `stepId` is geen vraag in de gespeelde versie | Verder spelen zonder klas voor deze vraag |
| `invalid_answer` | 422 | `answerId` hoort niet bij de lopende vraag | — (fout in de app) |
| `too_many_class_sessions` | 429 | Al 10 lopende sessies voor deze organisatie, of te veel starts per uur | Melding tonen; gewoon spelen kan |

Bij een netwerkfout of time-out speelt de app verder als gewone cursus en wacht hij niet (FR-038,
spec Beslissingen 11).

---

## POST /class-sessions

Start een sessie. Het CMS zet hem in de wachtruimte.

De app MUST een eigen lopende sessie eerst beëindigen (`DELETE`) voordat hij een nieuwe start: het
CMS kan Quests van dezelfde organisatie niet uit elkaar houden (plan, research R6). Een vergeten
sessie eindigt na 15 minuten zonder contact.

**Request**

```json
{ "courseId": 345, "versionNumber": 3 }
```

`versionNumber` is de gedownloade versie; die mag ouder zijn dan de live versie, zolang de cursus nu
voor deze Quest zichtbaar is en die versie gepubliceerd is geweest.

**201** — dezelfde vorm als `GET /class-sessions/:sessionId` (zie onder), met `status: "lobby"`.

**404** `not_found` (cursus niet zichtbaar, versie bestaat niet) · **429** `too_many_class_sessions`

---

## GET /class-sessions/:sessionId

De actuele stand. Met `?after=<revision>`: wacht tot `revision` hoger is dan `after`, hoogstens
20 seconden, en geeft dan de stand (ook als er niets veranderde). Zonder `after`: direct. Elk verzoek
telt als teken van leven; de app MUST zolang de sessie loopt steeds een verzoek open hebben of
minstens elke 10 s een verzoek doen.

**200**

```json
{
  "classSession": {
    "id": "q1Zk8sV0bTn3pXy2aLm9Qw",
    "code": "482913",
    "status": "started",
    "revision": 17,
    "serverTime": "2026-12-09T10:15:03.120Z",
    "votingSeconds": 30,
    "participantCount": 23,
    "question": {
      "momentIndex": 2,
      "stepId": 9002,
      "phase": "closed",
      "closesAt": "2026-12-09T10:15:01.000Z",
      "remainingMs": 0,
      "votedCount": 21,
      "results": [
        { "answerId": 501, "count": 15, "percent": 71 },
        { "answerId": 502, "count": 6, "percent": 29 }
      ],
      "playerAnswerId": null
    }
  }
}
```

- `status`: `"lobby"` (wachten op "Les starten"; de cursus MUST in VR nog niet beginnen, FR-006) of
  `"started"`.
- `code`: de sessiecode, om in VR te tonen zodat de docent de juiste sessie kiest.
- `question`: `null` als er nog geen vraagmoment is geweest; anders het laatste.
  - `phase`: `"open"` (stemmen loopt; de app laat de speler wachten, FR-028), `"closed"` (uitslag
    bekend; de speler mag kiezen) of `"answered"` (keuze doorgegeven).
  - `results`: `null` zolang `phase` = `"open"`, of als niemand stemde. Anders één regel per
    antwoord-id van de vraag, in volgorde A–D; percentages zijn hele getallen en tellen op tot 100.
  - `remainingMs`: resterende stemtijd volgens de server (0 als gesloten).
- `revision` stijgt bij elke wijziging.

**401** `relink_required` · **404** `not_found` · **410** `class_session_ended`

---

## POST /class-sessions/:sessionId/questions

De Quest is bij een vraag. Opent een vraagmoment met de huidige stemtijd. Is er nog een moment open,
dan wordt dat eerst gesloten.

**Request** `{ "stepId": 9002 }` — het `id` van het vraag-onderdeel uit `GET /courses/:courseId`.

**201** — de stand zoals bij `GET`, met `question.phase = "open"`.

**409** `class_session_not_started` · **410** `class_session_ended` · **422** `invalid_question`

---

## POST /class-sessions/:sessionId/questions/current/player-answer

Het antwoord dat de speler koos. De app stuurt dit pas als `phase` = `"closed"`; komt het toch binnen
terwijl het moment open is (klokverschil), dan sluit het CMS eerst (FR-028).

**Request** `{ "answerId": 501 }`

**200** — de stand zoals bij `GET`, met `question.phase = "answered"` en `playerAnswerId`.

**409** `question_not_open` · **410** `class_session_ended` · **422** `invalid_answer`

---

## DELETE /class-sessions/:sessionId

Beëindigt de sessie (einde cursus of gestopt). Het schoolscherm toont het eindoverzicht; daarna
bewaart het CMS niets.

**204** · **404** `not_found` · **410** `class_session_ended` (al beëindigd; de app mag dit negeren)

---

## Gedrag van de app (samenvatting voor de Quest-app-spec)

1. "Klassikaal spelen" → `POST /class-sessions` → sessiecode tonen in VR, long-pollen tot `started`.
2. Bij een vraag: `POST .../questions`, antwoordknoppen uit, long-pollen tot `phase` = `closed`,
   percentages tonen, antwoordknoppen aan.
3. Keuze → `POST .../player-answer`, cursus volgt de keuze.
4. Einde of stoppen → `DELETE`.
5. Bij `410`, netwerkfout of time-out (> 5 s zonder antwoord op een niet-long-poll-verzoek): stoppen
   met klassikaal en gewoon verder spelen.
