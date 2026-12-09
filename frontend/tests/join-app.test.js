import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import JoinApp from '../src/join/JoinApp.vue'
import { FakeEventSource, installEventSource, participantQuestion, participantState } from './classroomHarness'
import { jsonResponse } from './helpers'

// The phone page (specs/017 contracts/ui.md "/join").

const ID = 'q1Zk8sV0bTn3pXy2aLm9Qw'

function respond({ join = () => jsonResponse(200, { sessionId: ID }), vote = () => jsonResponse(201, { answerId: 501 }) } = {}) {
  globalThis.fetch.mockImplementation(async (url, init) => {
    if (url === '/api/class/join') return join(JSON.parse(init.body))
    if (url.endsWith('/votes')) return vote(JSON.parse(init.body))
    return jsonResponse(404, {})
  })
}

async function mountAt(path) {
  window.history.replaceState(null, '', path)
  const wrapper = mount(JoinApp)
  await flushPromises()
  return wrapper
}

async function push(state) {
  FakeEventSource.last().emit('state', { state })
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
  window.history.replaceState(null, '', '/')
})

describe('joining', () => {
  it('asks for the code without one in the address', async () => {
    respond()
    const wrapper = await mountAt('/join')
    const input = wrapper.get('input')
    expect(wrapper.text()).toContain('Typ de code van het scherm')
    expect(input.attributes('inputmode')).toBe('numeric')
    expect(input.attributes('autocomplete')).toBe('off')
    expect(wrapper.text()).toContain('Meedoen is anoniem. We bewaren niets van jou.')
    await input.setValue('482 913')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    const [url, init] = globalThis.fetch.mock.calls[0]
    expect(url).toBe('/api/class/join')
    expect(init.headers['X-Requested-With']).toBe('class')
    expect(JSON.parse(init.body)).toEqual({ code: '482913' })
    expect(FakeEventSource.last().url).toBe(`/api/class/sessions/${ID}/events`)
  })

  it('joins at once with the code in the address and waits in the lobby', async () => {
    respond()
    const wrapper = await mountAt('/join/482913')
    expect(wrapper.get('[data-test="joining"]').text()).toBe('Verbinding maken…')
    await push(participantState(null, 'lobby'))
    expect(wrapper.get('[data-test="lobby"]').text()).toContain('Je doet mee!')
    expect(wrapper.text()).toContain('Wacht tot de les begint…')
  })

  it('shows the message of a wrong code', async () => {
    respond({
      join: () => jsonResponse(404, { error: { code: 'class_session_not_found', message: 'Deze les bestaat niet of is afgelopen. Controleer de code.' } }),
    })
    const wrapper = await mountAt('/join/000000')
    expect(wrapper.get('[data-test="code-error"]').text()).toBe('Deze les bestaat niet of is afgelopen. Controleer de code.')
  })

  it('says when the lesson is full', async () => {
    respond({ join: () => jsonResponse(409, { error: { code: 'class_session_full', message: 'Deze les is vol.' } }) })
    const wrapper = await mountAt('/join/482913')
    expect(wrapper.get('[data-test="full"]').text()).toBe('Deze les is vol.')
  })
})

describe('voting', () => {
  it('shows the buttons, sends the first choice and shows it as received after 201', async () => {
    respond()
    const wrapper = await mountAt('/join/482913')
    await push(participantState())
    expect(wrapper.get('[data-test="watch"]').text()).toBe('Kijk mee…')

    await push(participantState(participantQuestion()))
    const buttons = wrapper.findAll('[data-test="answer-button"]')
    expect(buttons.map((b) => b.text())).toEqual(['AAlarm slaan', 'BSpringen'])
    expect(wrapper.get('[data-test="timer"]').text()).toBe('0:24')
    await buttons[0].trigger('click')
    await flushPromises()
    expect(JSON.parse(globalThis.fetch.mock.calls.at(-1)[1].body)).toEqual({ answerId: 501 })
    expect(wrapper.get('[data-test="received"]').text()).toBe('Je stem is ontvangen')
    const after = wrapper.findAll('[data-test="answer-button"]')
    expect(after[0].attributes('aria-pressed')).toBe('true')
    expect(after[1].attributes('disabled')).toBeDefined()
  })

  it('does not show a vote as received without a 201', async () => {
    respond({ vote: () => jsonResponse(409, { error: { code: 'question_not_open' } }) })
    const wrapper = await mountAt('/join/482913')
    await push(participantState(participantQuestion()))
    await wrapper.findAll('[data-test="answer-button"]')[0].trigger('click')
    await flushPromises()
    expect(wrapper.find('[data-test="received"]').exists()).toBe(false)
  })

  it('shows percentages after closing and the result after the choice of the player', async () => {
    respond()
    const wrapper = await mountAt('/join/482913')
    const results = [{ answerId: 501, percent: 71 }, { answerId: 502, percent: 29 }]
    await push(participantState(participantQuestion({ phase: 'closed', myAnswerId: 502, results })))
    expect(wrapper.findAll('[data-test="result-row"]').map((r) => r.text())).toEqual(['AAlarm slaan71%', 'BSpringen29%jouw keuze'])
    expect(wrapper.get('[data-test="waiting-player"]').text()).toBe('De speler kiest nu…')

    await push(participantState(participantQuestion({
      phase: 'answered', myAnswerId: 502, results, correctAnswerIds: [501], playerAnswerId: 501, feedback: 'Eerst alarmeren.',
    })))
    expect(wrapper.get('[data-test="player"]').text()).toBe('De speler koos A')
    expect(wrapper.get('[data-test="own-result"]').text()).toBe('Helaas, dat was niet goed.')
    expect(wrapper.get('[data-test="feedback"]').text()).toBe('Eerst alarmeren.')
  })

  it('says well done for a correct vote', async () => {
    respond()
    const wrapper = await mountAt('/join/482913')
    await push(participantState(participantQuestion({
      phase: 'answered', myAnswerId: 501, results: [{ answerId: 501, percent: 100 }, { answerId: 502, percent: 0 }], correctAnswerIds: [501], playerAnswerId: 501,
    })))
    expect(wrapper.get('[data-test="own-result"]').text()).toBe('Jij had het goed!')
  })
})

describe('end and connection', () => {
  it('shows the end without reconnecting (US2)', async () => {
    respond()
    const wrapper = await mountAt('/join/482913')
    await push(participantState())
    FakeEventSource.last().emit('ended', { reason: 'ended' })
    await flushPromises()
    expect(wrapper.get('[data-test="ended"]').text()).toBe('De les is afgelopen. Bedankt voor het meedoen!')
    expect(FakeEventSource.last().closed).toBe(true)
  })

  it('shows a bar while the connection is gone (US5)', async () => {
    respond()
    const wrapper = await mountAt('/join/482913')
    await push(participantState())
    FakeEventSource.last().fail()
    await flushPromises()
    expect(wrapper.get('[data-test="offline"]').text()).toBe('Verbinding maken…')
    await push(participantState())
    expect(wrapper.find('[data-test="offline"]').exists()).toBe(false)
  })
})
