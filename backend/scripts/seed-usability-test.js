// Fills an EMPTY usability-test environment with the begin state of the usability test of
// december 2026 (docs/usability-testomgeving.md § Klaarzetten):
//   docker compose exec -e NODE_ENV=development api node scripts/seed-usability-test.js
// - the organisation of the tester, Yonder kopgroep, without videos or courses;
// - other organisations (Zwembad Veenendaal among them), each with videos and courses that are
//   published as "Algemeen beschikbaar", so the tester finds them in the course library.
// Organisations, courses and publications go through the same services as the CMS itself, so the
// data is exactly what clicking in the CMS would give. Video files are placeholders (they do not
// play); every video gets a simple coloured thumbnail, made with ffmpeg.
// Development only: refuses to run with NODE_ENV=production, and refuses to run when the tester's
// organisation already exists (start from an empty environment: klaarzetten-test.bat).
// All passwords are test values for the local test environment only.
import { execFile } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { config } from '../src/config/env.js'
import { db } from '../src/db/knex.js'
import * as videoStorage from '../src/lib/videoStorage.js'
import { createOrganisation } from '../src/modules/organisations/organisationService.js'
import { createCourse, publishCourse, saveDraft } from '../src/modules/courses/courseService.js'

const run = promisify(execFile)

const TESTER = { name: 'Yonder kopgroep', loginCode: 'YONDER-KOPGROEP', password: 'MooiWachtwoord' }
const OTHER_PASSWORD = 'Test123456'

// 64x32 grey JPEG (as seed-videos.js), used when ffmpeg cannot make a thumbnail.
const PLACEHOLDER_JPEG = Buffer.from(
  '/9j/4AAQSkZJRgABAgAAAQABAAD//gAQTGF2YzYyLjI4LjEwMgD/2wBDAAgQEBMQExYWFhYWFhoYGhsbGxoaGhobGxsdHR0iIiIdHR0bGx0dICAiIiUmJSMjIiMmJigoKDAwLi44ODpFRVP/xABMAAEBAAAAAAAAAAAAAAAAAAAABgEBAQAAAAAAAAAAAAAAAAAAAAQQAQAAAAAAAAAAAAAAAAAAAAARAQAAAAAAAAAAAAAAAAAAAAD/wAARCAAgAEADASIAAhEAAxEA/9oADAMBAAIRAxEAPwCnAWJQAAAAAAAAAAAAAH//2Q==',
  'base64',
)

/**
 * The other organisations. Each course: a start video, one question with three answers (the
 * first is correct) and per answer its own video, which ends the course. `extraVideos` are loose
 * videos in the library. `flat` courses use flat videos (specs/012).
 */
const ORGANISATIONS = [
  {
    name: 'Zwembad Veenendaal',
    colours: ['#3d7ea6', '#1d4e89'],
    courses: [
      {
        name: 'Toezicht bij het golfslagbad',
        description: 'Wanneer de golven aan gaan, verandert het bad. Leer waar je op let en wanneer je ingrijpt.',
        question: 'De golven zijn net aangezet en een zwemmer raakt achter de golven uit zicht. Wat doe je?',
        feedback: 'Bij golfslag verlies je zwemmers snel uit het oog. Zet de golven stil zodat je het bad weer kunt overzien.',
        answers: ['Ik zet de golfslag stil en zoek de zwemmer', 'Ik wacht tot de golven voorbij zijn', 'Ik roep de zwemmer vanaf de kant'],
      },
      {
        name: 'Drukte op een zomerse zondag',
        description: 'Een vol buitenbad vraagt om een vaste scanroute. Oefen het overzicht houden bij veel bezoekers.',
        question: 'Het is druk en je ziet twee kinderen ruzie maken bij de rand van het diepe. Wat doe je?',
        feedback: 'Spreek de kinderen direct aan en houd ondertussen het water in de gaten; ruzie aan de rand leidt vaak tot een val.',
        answers: ['Ik spreek ze direct aan en blijf het water scannen', 'Ik laat een collega het oplossen zonder iets te zeggen', 'Ik negeer het, het is maar spel'],
      },
    ],
    extraVideos: ['Overzicht buitenbad bij hoogtij', 'Golfslagbad zonder golven'],
  },
  {
    name: 'Zwembad Oosterhout',
    colours: ['#2a9d8f', '#1b6f65'],
    courses: [
      {
        name: 'Een bewusteloze zwemmer',
        description: 'Een zwemmer drijft roerloos op het water. Oefen de eerste minuut: alarm, redding en eerste hulp.',
        question: 'Je ziet een zwemmer roerloos op zijn buik drijven. Wat doe je eerst?',
        feedback: 'Eerst alarm slaan: zo komt er hulp terwijl jij de zwemmer redt. Elke seconde telt.',
        answers: ['Ik sla alarm en haal de zwemmer uit het water', 'Ik roep eerst of hij me hoort', 'Ik loop naar de EHBO-post voor de AED'],
      },
      {
        name: 'Kramp in het diepe',
        description: 'Een baantjeszwemmer krijgt kramp midden in het diepe. Kies de juiste hulpmiddelen.',
        question: 'Een zwemmer roept om hulp en pakt zijn kuit vast in het diepe. Wat doe je?',
        feedback: 'Reik eerst een hulpmiddel aan vanaf de kant. Zelf het water in gaan is pas nodig als dat niet lukt.',
        answers: ['Ik reik een stok of drijfmiddel aan vanaf de kant', 'Ik spring er meteen in', 'Ik roep dat hij rustig moet blijven'],
      },
    ],
    extraVideos: ['Baantjes trekken in de ochtend'],
  },
  {
    name: 'Zwemschool Spetter',
    colours: ['#e9c46a', '#c99a2e'],
    courses: [
      {
        name: 'Zwemles: wachtrij aan de kant',
        description: 'Tijdens de zwemles staan kinderen op hun beurt te wachten. Hoe houd je de groep veilig?',
        question: 'Een kind uit de wachtrij springt zonder te vragen in het diepe. Wat doe je?',
        feedback: 'Haal het kind direct terug met een hulpmiddel en houd de rest van de groep op de kant.',
        answers: ['Ik haal het kind terug en houd de groep op de kant', 'Ik ga verder met de les', 'Ik laat het kind even zwemmen'],
      },
    ],
    extraVideos: ['Zwemles groep 3, diploma A', 'Watergewenning in het instructiebad'],
  },
  {
    name: 'Reddingsbrigade Kustwacht Zuid',
    colours: ['#e76f51', '#a8432c'],
    courses: [
      {
        name: 'Stroming bij de buitenbaan',
        description: 'Ook in een buitenbad met stromingsbaan kan een zwemmer worden meegesleurd. Oefen de juiste aanpak.',
        question: 'Een zwemmer wordt door de stroming tegen het rooster gedrukt. Wat doe je?',
        feedback: 'Zet eerst de stroming uit. Pas daarna kun je veilig helpen zonder zelf in gevaar te komen.',
        answers: ['Ik zet de stroming uit en help de zwemmer', 'Ik trek de zwemmer weg tegen de stroming in', 'Ik wacht tot de stroming hem loslaat'],
      },
      {
        name: 'Reddingsgreep oefenen',
        description: 'Instructievideo met de kopgreep en de okselgreep, vanaf de kant gefilmd.',
        question: 'Welke greep gebruik je bij een zwemmer die nog bij bewustzijn is en in paniek raakt?',
        feedback: 'Bij paniek benader je de zwemmer van achteren en gebruik je de okselgreep, zodat hij jou niet kan vastgrijpen.',
        answers: ['De okselgreep, van achteren benaderd', 'De kopgreep, van voren benaderd', 'Ik laat de zwemmer eerst uitrazen'],
        flat: true,
      },
    ],
    extraVideos: ['Oefenavond reddingsbrigade'],
  },
  {
    name: 'ROC Sport en Bewegen',
    colours: ['#8e7dbe', '#5b4b8a'],
    courses: [
      {
        name: 'Hoofdletsel bij de startblokken',
        description: 'Een duik van het startblok gaat mis. Herken nekletsel en handel juist.',
        question: 'Een zwemmer duikt van het startblok en blijft stil onder water liggen. Wat doe je?',
        feedback: 'Bij een vermoeden van nekletsel haal je de zwemmer voorzichtig boven met het hoofd in één lijn met de romp.',
        answers: ['Ik haal hem boven met het hoofd stabiel', 'Ik trek hem snel aan zijn armen omhoog', 'Ik wacht tot hij zelf bovenkomt'],
      },
    ],
    extraVideos: ['Startblokken in het wedstrijdbad', 'Duikplank 3 meter'],
  },
  {
    name: 'Zwembad De Hoven',
    colours: ['#457b9d', '#264653'],
    courses: [
      {
        name: 'Onwel na het eten',
        description: 'Een bezoeker voelt zich niet goed op de ligweide. Wanneer is het ernstig?',
        question: 'Een man zit bleek en zwetend op de rand en zegt dat hij pijn op de borst heeft. Wat doe je?',
        feedback: 'Pijn op de borst is een alarmsignaal: bel 112, laat de AED halen en blijf bij de man.',
        answers: ['Ik bel 112, laat de AED halen en blijf bij hem', 'Ik geef hem een glas water', 'Ik zeg dat hij even moet gaan liggen'],
      },
      {
        name: 'Glijbaan: botsing onderaan',
        description: 'Twee kinderen komen tegelijk onderaan de glijbaan. Leer het startsein en de controle beneden.',
        question: 'Een kind komt van de glijbaan terwijl er nog iemand in de landingsbak zwemt. Wat doe je?',
        feedback: 'Stop direct de glijbaan bovenaan en help het kind in de landingsbak weg. Voorkom de volgende botsing.',
        answers: ['Ik stop de glijbaan en help het kind weg', 'Ik fluit naar het kind in de landingsbak', 'Ik let beter op bij de volgende'],
      },
    ],
    extraVideos: ['Glijbaan van bovenaf gefilmd'],
  },
]

const VIDEO_ENDINGS = ['goede afloop', 'het loopt mis', 'te laat']

const randomInt = (min, max) => min + Math.floor(Math.random() * (max - min + 1))

/** A code as the CMS suggests it: capitals, digits and hyphens. */
function loginCodeOf(name) {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

/** A thumbnail like a pool scene: a light band on top and the colour of the organisation below. */
async function makeThumbnail(file, { colour, flat }) {
  const size = flat ? '640x360' : '640x320'
  const filter = `color=c=0xdfe9f0:s=${size},drawbox=y=ih*0.45:w=iw:h=ih*0.55:color=${colour.replace('#', '0x')}:t=fill`
  try {
    await run('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', filter, '-frames:v', '1', file])
  } catch {
    await writeFile(file, PLACEHOLDER_JPEG)
  }
}

async function insertVideo(organisationId, { name, description = null, colour, flat = false }) {
  const keys = videoStorage.newVideoKeys(organisationId)
  const thumbnail = videoStorage.getPath(keys.thumbnailStorageKey)
  const file = videoStorage.getPath(keys.storageKey)
  await mkdir(path.dirname(thumbnail), { recursive: true })
  await mkdir(path.dirname(file), { recursive: true })
  await makeThumbnail(thumbnail, { colour, flat })
  await writeFile(file, Buffer.from('placeholder'))
  const [id] = await db('Video').insert({
    ownerOrganisationId: organisationId,
    name,
    description,
    ...keys,
    fileSizeBytes: randomInt(150, 1800) * 1024 ** 2,
    durationSeconds: randomInt(20, 180),
    visibility: 'public',
    videoMode: flat ? 'flat' : '360',
    // Spread over the last months, so sorting on date shows a mix.
    uploadedAt: new Date(Date.now() - randomInt(7, 180) * 24 * 60 * 60 * 1000),
  })
  return id
}

/** Start video → question → per answer an end video; the first answer is correct. */
async function createPublishedCourse(organisationId, course, colours) {
  const flat = course.flat === true
  const colour = (i) => colours[i % colours.length]
  const startVideoId = await insertVideo(organisationId, { name: `${course.name}: de situatie`, colour: colour(0), flat })
  const endVideoIds = []
  for (const [i, ending] of VIDEO_ENDINGS.entries()) {
    endVideoIds.push(await insertVideo(organisationId, { name: `${course.name}: ${ending}`, colour: colour(i + 1), flat }))
  }

  const draft = await createCourse(organisationId, { name: course.name, description: course.description })
  const steps = [
    { key: 'start', stepType: 'video', isStart: true, positionX: 0, positionY: 0, videoId: startVideoId, nextStepKey: 'vraag' },
    {
      key: 'vraag',
      stepType: 'question',
      isStart: false,
      positionX: 0,
      positionY: 260,
      questionText: course.question,
      feedback: course.feedback,
      answers: course.answers.map((answerText, i) => ({ answerText, isCorrect: i === 0, nextStepKey: `einde${i}` })),
    },
    ...endVideoIds.map((videoId, i) => ({
      key: `einde${i}`,
      stepType: 'video',
      isStart: false,
      positionX: (i - 1) * 260,
      positionY: 520,
      videoId,
      nextStepKey: null,
    })),
  ]
  await saveDraft(draft.id, organisationId, {
    draftVersionNumber: draft.draftVersionNumber,
    name: course.name,
    description: course.description,
    steps,
  })
  await publishCourse(draft.id, organisationId, { visibility: 'public' })
}

export async function seedUsabilityTest() {
  if (config.NODE_ENV === 'production') throw new Error('seed-usability-test must not run in production')
  if (await db('Organisation').where({ loginCode: TESTER.loginCode }).first('id')) {
    throw new Error(`${TESTER.loginCode} already exists. Start from an empty test environment (klaarzetten-test.bat).`)
  }
  const admin = await db('Administrator').orderBy('id').first('id')
  if (!admin) throw new Error('No administrator yet. Create one first (klaarzetten-test.bat does this).')

  await createOrganisation(TESTER, admin.id)
  const summary = [`${TESTER.name} (${TESTER.loginCode}): tester, no videos or courses`]

  for (const org of ORGANISATIONS) {
    const created = await createOrganisation({ name: org.name, loginCode: loginCodeOf(org.name), password: OTHER_PASSWORD }, admin.id)
    for (const course of org.courses) await createPublishedCourse(created.id, course, org.colours)
    for (const [i, name] of org.extraVideos.entries()) {
      await insertVideo(created.id, { name, colour: org.colours[i % org.colours.length] })
    }
    const videos = org.courses.length * (1 + VIDEO_ENDINGS.length) + org.extraVideos.length
    summary.push(`${org.name} (${created.loginCode}): ${org.courses.length} public courses, ${videos} public videos`)
  }
  return summary
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isMain) {
  try {
    const summary = await seedUsabilityTest()
    console.log('Usability begin state created:')
    for (const line of summary) console.log(`  ${line}`)
    console.log(`Passwords: ${TESTER.loginCode} uses the tester password; all other organisations use the shared test password.`)
  } catch (err) {
    console.error(err.message)
    if (err.fields) console.error(JSON.stringify(err.fields, null, 2))
    process.exitCode = 1
  } finally {
    await db.destroy()
  }
}
