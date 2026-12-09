# Data Model: Klassikale les

**Geen wijziging aan de database of het ERD** (`docs/Diagrams.simp`). Alles hieronder bestaat alleen
in het geheugen van het API-proces (research R1) en is weg zodra de sessie eindigt of de API
herstart. Namen zijn de namen in de code (Engels, constitutie VI).

Alleen gelezen uit MariaDB: `CourseVersion` (`courseId`, `versionNumber`, `name`, `publishedAt`),
`CourseStep` (`id`, `courseVersionId`, `stepType = 'question'`, `questionText`, `feedback`) en
`Answer` (`id`, `courseStepId`, `answerText`, `isCorrect`, `sortOrder`) — research R13.

## ClassSession

| Veld | Type | Regels |
| --- | --- | --- |
| `id` | string | 16 willekeurige bytes, base64url (22 tekens); uniek; staat in alle URL's (R7) |
| `code` | string | 6 cijfers met voorloopnullen; uniek onder lopende sessies; alleen om mee te doen |
| `organisationId` | int | uit de koppelcode van de Quest (`requireQuest`); nooit uit invoer |
| `courseId`, `versionNumber`, `courseName` | int, int, string | de versie die de Quest speelt (FR-005) |
| `questions` | Map stepId → Question | alleen vraag-onderdelen van die versie (R13) |
| `status` | `'lobby'` \| `'started'` | zie toestanden; een beëindigde sessie bestaat niet meer |
| `votingSeconds` | 15 \| 30 \| 45 \| 60 | standaard 30 (FR-014); geldt vanaf het volgende vraagmoment |
| `createdAt`, `startedAt` | Date | `startedAt` gezet bij "Les starten" |
| `lastQuestContactAt` | Date | elk Quest-verzoek zet hem (FR-035); > 30 s geleden → "geen verbinding" (FR-015) |
| `revision` | int | +1 bij elke wijziging; voor long-polling (R3) en samenvoegen van uitzendingen (R11) |
| `participants` | Map token → Participant | hoogstens 100 (FR-024) |
| `moments` | QuestionMoment[] | in speelvolgorde; het laatste is het lopende of laatst gesloten |
| `peakParticipants` | int | alleen voor de logregel bij het einde (R20) |

**Question** (kopie uit de versie): `stepId`, `text`, `feedback` (of `null`), `answers`: lijst van
`{ id, text, isCorrect, letter: 'A'–'D' }` in `sortOrder`. 2–4 antwoorden; een vraag zonder antwoorden
(kan niet gepubliceerd worden, spec 006) wordt geweigerd met `422 invalid_question`.

## Participant

| Veld | Type | Regels |
| --- | --- | --- |
| `token` | string | 24 willekeurige bytes base64url; in cookie `cls_p` (R5); nooit gelogd |
| `joinedAt` | Date | |
| `lastSeenAt` | Date | open SSE-verbinding of verzoek; > 30 s zonder → telt niet in "y" (edge case) |
| `openStreams` | int | aantal open SSE-verbindingen (hoogstens 5, R10) |

Geen naam, bijnaam, IP of apparaatgegevens (FR-050).

## QuestionMoment

| Veld | Type | Regels |
| --- | --- | --- |
| `index` | int | 1, 2, … (volgorde in het eindoverzicht) |
| `stepId` | int | de vraag; dezelfde vraag kan meerdere momenten hebben (edge case) |
| `phase` | `'open'` \| `'closed'` \| `'answered'` | zie toestanden |
| `openedAt`, `closesAt`, `closedAt` | Date | `closesAt = openedAt + votingSeconds` |
| `closedBy` | `'timer'` \| `'teacher'` \| `'player'` \| `'next_question'` \| `'session_end'` | |
| `votes` | Map participantToken → answerId | eerste keuze telt; een tweede wordt geweigerd (FR-023) |
| `votedCount`, `eligibleCount` | int | "x van y" (y = meespelers die nu actief zijn) |
| `results` | `{ answerId, count, percent }[]` \| null | berekend bij sluiten; `null` zonder stemmen (R12) |
| `percentCorrect` | int \| null | % stemmen op een goed antwoord; `null` als niemand stemde of geen antwoord goed is |
| `playerAnswerId` | int \| null | gezet door FR-033 |

Bij het einde van de sessie wordt van elk moment het eindoverzicht gemaakt (`index`, vraagtekst,
`hasCorrectAnswer`, `percentCorrect`, keuze van de speler + goed/fout) en één keer naar open schoolschermen gestuurd;
daarna wordt alles verwijderd (FR-016, FR-052).

## Toestanden

```text
                POST /class-sessions (Quest)
                          │
                          ▼
                     ┌─────────┐   "Les starten" (docent)   ┌──────────┐
                     │  lobby  │ ─────────────────────────▶ │ started  │
                     └─────────┘                            └──────────┘
                          │                                      │
                          └────────────── einde ◀────────────────┘
   einde = DELETE door Quest | "Les beëindigen" (docent) | 15 min geen Quest-contact | 3 uur na start
           (bij einde: laatste uitzending met eindoverzicht, daarna uit de store)

QuestionMoment (alleen in 'started'):

   POST questions ──▶ open ──(timer | docent sluit | nieuwe vraag | einde)──▶ closed
                        │                                                      │
                        └──(antwoord speler; eerst sluiten, FR-028)──▶ closed ─┘
                                                                               │
                                              POST player-answer ──▶ answered
```

Regels:
- Een vraag openen kan alleen in `started` (`409 class_session_not_started`).
- Een nieuwe vraag terwijl het vorige moment `open` is, sluit dat eerst (`closedBy: 'next_question'`).
- Stemmen kan alleen in fase `open` en alleen op een antwoord van die vraag; een tweede stem of een stem
  na sluiten → `409`.
- `player-answer` kan in `open` (sluit eerst) of `closed`; in `answered` → `409 question_not_open`.
- De stemtijd wijzigen raakt een open moment niet.

## Store (`classroomStore.js`)

- `byId: Map<id, ClassSession>`, `byCode: Map<code, id>`.
- Een timer per sessie (elke 30 s) controleert FR-004c/d en de "geen verbinding"-melding.
- Bij het einde: timers stoppen, laatste uitzending, open SSE-verbindingen sluiten, beide maps
  opschonen.
