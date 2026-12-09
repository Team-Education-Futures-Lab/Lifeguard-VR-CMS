import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ClassroomScreenView from '../src/views/ClassroomScreenView.vue'
import { ui } from '../src/lib/ui'
import { FakeEventSource, installEventSource, teacherQuestion, teacherState } from './classroomHarness'
import { jsonResponse, mockSession, routerAt } from './helpers'

// The school screen (specs/017 contracts/ui.md "/classroom/:sessionId").

const ID = 'q1Zk8sV0bTn3pXy2aLm9Qw'

async function mountScreen(respond = () => jsonResponse(200, { classSession: teacherState() })) {
  mockSession('organisation', respond)
  const router = await routerAt('/course-library')
  const wrapper = mount(ClassroomScreenView, { props: { sessionId: ID }, global: { plugins: [router] } })
  await flushPromises()
  return wrapper
}

async function push(state) {
  FakeEventSource.last().emit('state', { classSession: state })
  await flushPromises()
}

beforeEach(() => {
  installEventSource()
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] })
  vi.setSystemTime(new Date('2026-12-09T10:00:00.000Z'))
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('waiting room', () => {
  it('shows the QR code, the code, the count and Les starten', async () => {
    const wrapper = await mountScreen()
    expect(FakeEventSource.last().url).toBe(`/api/organisation/class-sessions/${ID}/events`)
    await push(teacherState({ status: 'lobby', participantCount: 12 }))
    const lobby = wrapper.get('[data-test="lobby"]')
    expect(lobby.get('svg[role="img"]').attributes('aria-label')).toBe('QR-code om mee te doen')
    expect(lobby.get('[data-test="code"]').text()).toBe('482 913')
    expect(lobby.text()).toContain('12 meespelers doen mee')
    expect(lobby.get('[data-test="scan"]').text()).toBe('Scan de QR-code met je telefoon om mee te doen')
    expect(lobby.get('[data-test="fallback"]').text()).toMatch(/^Lukt scannen niet\? Ga naar .+\/join en typ de code 482 913$/)
    expect(lobby.text()).toContain('De cursus in de bril begint als je op Les starten drukt.')

    await wrapper.get('[data-test="start"]').trigger('click')
    await flushPromises()
    expect(globalThis.fetch).toHaveBeenCalledWith(`/api/organisation/class-sessions/${ID}/start`, expect.objectContaining({ method: 'POST' }))
  })
})

describe('question moments', () => {
  it('shows no results while voting is open, with the count and the timer', async () => {
    const wrapper = await mountScreen()
    await push(teacherState({ question: teacherQuestion() }))
    const q = wrapper.get('[data-test="question"]')
    expect(q.text()).toContain('Wat doe je eerst?')
    expect(q.findAll('[data-test="answer"]')).toHaveLength(2)
    expect(q.find('[data-test="result"]').exists()).toBe(false)
    expect(q.get('[data-test="voted"]').text()).toBe('1 van 2 hebben gestemd')
    expect(q.get('[data-test="timer"]').text()).toBe('0:24')
    expect(q.text()).toContain('De speler wacht tot de stemming sluit.')
    vi.advanceTimersByTime(4000)
    await flushPromises()
    expect(q.get('[data-test="timer"]').text()).toBe('0:20')
  })

  it('says when everybody voted', async () => {
    const wrapper = await mountScreen()
    await push(teacherState({ question: teacherQuestion({ votedCount: 2 }) }))
    expect(wrapper.get('[data-test="voted"]').text()).toBe('Iedereen heeft gestemd')
  })

  it('closes the voting and ignores question_not_open', async () => {
    const wrapper = await mountScreen((url) =>
      url.endsWith('/close-voting')
        ? jsonResponse(409, { error: { code: 'question_not_open', message: 'Er is nu geen vraag open.' } })
        : jsonResponse(200, {}),
    )
    await push(teacherState({ question: teacherQuestion() }))
    await wrapper.get('[data-test="close"]').trigger('click')
    await flushPromises()
    expect(globalThis.fetch).toHaveBeenCalledWith(`/api/organisation/class-sessions/${ID}/close-voting`, expect.objectContaining({ method: 'POST' }))
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  })

  it('shows the results after closing and the choice of the player after answering', async () => {
    const wrapper = await mountScreen()
    const results = [{ answerId: 501, count: 15, percent: 71 }, { answerId: 502, count: 6, percent: 29 }]
    await push(teacherState({ question: teacherQuestion({ phase: 'closed', results }) }))
    expect(wrapper.findAll('[data-test="result"]').map((r) => r.text())).toEqual(['71% · 15 stemmen', '29% · 6 stemmen'])
    expect(wrapper.text()).toContain('De speler kiest nu een antwoord in de bril.')

    await push(teacherState({ question: teacherQuestion({ phase: 'answered', results, playerAnswerId: 502 }) }))
    const answers = wrapper.findAll('[data-test="answer"]')
    expect(answers[0].get('[data-test="correct"]').text()).toBe('✓ Goed')
    expect(answers[1].get('[data-test="player-choice"]').text()).toBe('Gekozen door de speler')
    expect(wrapper.get('[data-test="feedback"]').text()).toBe('Eerst alarmeren.')
  })

  it('says when nobody voted', async () => {
    const wrapper = await mountScreen()
    await push(teacherState({ question: teacherQuestion({ phase: 'closed', results: null }) }))
    expect(wrapper.get('[data-test="no-votes"]').text()).toBe('Niemand heeft gestemd.')
  })

  it('without a question: watch the screen', async () => {
    const wrapper = await mountScreen()
    await push(teacherState())
    expect(wrapper.get('[data-test="watch"]').text()).toContain('Kijk mee op het scherm.')
  })
})

describe('voting time (US3)', () => {
  it('marks the current value and sends a new one', async () => {
    const wrapper = await mountScreen()
    await push(teacherState())
    const buttons = wrapper.findAll('[data-test="voting-seconds"]')
    expect(buttons.map((b) => b.text())).toEqual(['15', '30', '45', '60'])
    expect(buttons[1].attributes('aria-pressed')).toBe('true')
    await buttons[0].trigger('click')
    await flushPromises()
    const call = globalThis.fetch.mock.calls.find(([url]) => url.endsWith('/voting-duration'))
    expect(call[1]).toMatchObject({ method: 'PUT', body: JSON.stringify({ seconds: 15 }) })
  })
})

describe('connection of the headset (US5)', () => {
  it('shows a yellow bar while the Quest is gone', async () => {
    const wrapper = await mountScreen()
    await push(teacherState({ questConnected: false }))
    expect(wrapper.get('[data-test="offline"]').text()).toBe(
      'De bril heeft geen verbinding. De les gaat verder zodra de bril weer verbonden is.',
    )
    await push(teacherState())
    expect(wrapper.find('[data-test="offline"]').exists()).toBe(false)
  })
})

describe('end (US2)', () => {
  const summary = [
    { momentIndex: 1, text: 'Wat doe je eerst?', hasCorrectAnswer: true, percentCorrect: 64, playerAnswerLetter: 'A', playerCorrect: true },
    { momentIndex: 2, text: 'En dan?', hasCorrectAnswer: true, percentCorrect: null, playerAnswerLetter: 'B', playerCorrect: false },
    { momentIndex: 3, text: 'Mening?', hasCorrectAnswer: false, percentCorrect: null, playerAnswerLetter: null, playerCorrect: null },
  ]

  it('shows the overview when the lesson ends', async () => {
    const wrapper = await mountScreen()
    await push(teacherState())
    FakeEventSource.last().emit('ended', { classSession: teacherState({ summary }) })
    await flushPromises()
    const rows = wrapper.findAll('[data-test="summary-row"]').map((r) => r.findAll('td').map((td) => td.text()))
    expect(rows).toEqual([
      ['Wat doe je eerst?', '64%', 'A · goed'],
      ['En dan?', '–', 'B · fout'],
      ['Mening?', 'geen goed antwoord', '–'],
    ])
    expect(wrapper.text()).toContain('Dit overzicht wordt niet bewaard. Als je deze pagina sluit, is het weg.')
    expect(FakeEventSource.last().closed).toBe(true)
  })

  it('says the lesson is over when opened after the end', async () => {
    const wrapper = await mountScreen()
    FakeEventSource.last().emit('ended', { classSession: null })
    await flushPromises()
    expect(wrapper.get('[data-test="gone"]').text()).toContain('Deze les is afgelopen.')
    expect(wrapper.find('a[href="/classroom"]').exists()).toBe(true)
  })

  it('ends the lesson after confirming', async () => {
    const wrapper = await mountScreen((url) =>
      url.endsWith('/end') ? jsonResponse(200, { classSession: teacherState({ summary: summary.slice(0, 1) }) }) : jsonResponse(200, {}),
    )
    await push(teacherState())
    await wrapper.get('[data-test="end"]').trigger('click')
    expect(ui.confirm.body).toBe('Wil je de les beëindigen? Meespelers kunnen daarna niet meer stemmen.')
    expect(ui.confirm.confirmLabel).toBe('Les beëindigen')
    ui.confirm.resolve(true)
    await flushPromises()
    expect(wrapper.findAll('[data-test="summary-row"]')).toHaveLength(1)
  })
})
