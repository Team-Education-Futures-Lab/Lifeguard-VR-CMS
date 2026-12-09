import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ClassroomListView from '../src/views/ClassroomListView.vue'
import { jsonResponse, mockSession, routerAt } from './helpers'

// The list of running classroom lessons (specs/017 contracts/ui.md "/classroom — lijst").

const session = (id, code, name) => ({ id, code, courseName: name, createdAt: '2026-12-09T09:02:00.000Z', status: 'started', participantCount: 12 })

async function mountAt(list) {
  mockSession('organisation', () => jsonResponse(200, { classSessions: list }))
  const router = await routerAt('/course-library')
  const wrapper = mount(ClassroomListView, { global: { plugins: [router] } })
  await flushPromises()
  return { wrapper, router }
}

beforeEach(() => vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] }))
afterEach(() => vi.useRealTimers())

describe('ClassroomListView', () => {
  it('explains how to start a lesson when none is running', async () => {
    const { wrapper } = await mountAt([])
    expect(wrapper.get('[data-test="empty"]').text()).toContain(
      'Er loopt nu geen klassikale les. Start een les op de bril: kies bij een cursus Klassikaal spelen.',
    )
    expect(wrapper.get('a[href="/quest#casten"]').text()).toBe('Hoe krijg ik het beeld van de bril op het scherm?')
  })

  it('opens the only lesson at once', async () => {
    const { router } = await mountAt([session('q1Zk8sV0bTn3pXy2aLm9Qw', '482913', 'Redden')])
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/classroom/q1Zk8sV0bTn3pXy2aLm9Qw')
  })

  it('lists more lessons with their code', async () => {
    const { wrapper } = await mountAt([session('a'.repeat(22), '482913', 'Redden'), session('b'.repeat(22), '000123', 'Zwemmen')])
    const cards = wrapper.findAll('[data-test="session"]')
    expect(cards).toHaveLength(2)
    expect(cards[0].text()).toContain('Redden')
    expect(cards[0].text()).toContain('Code 482 913')
    expect(cards[0].text()).toContain('12 meespelers')
    expect(cards[1].get('a').attributes('href')).toBe(`/classroom/${'b'.repeat(22)}`)
    expect(wrapper.text()).toContain('Zie je meer lessen? Kies de les met de code die in de bril staat.')
  })

  it('refreshes every 5 seconds and stops when it closes', async () => {
    const { wrapper } = await mountAt([])
    const calls = () => globalThis.fetch.mock.calls.filter(([url]) => url === '/api/organisation/class-sessions').length
    const before = calls()
    vi.advanceTimersByTime(5000)
    await flushPromises()
    expect(calls()).toBe(before + 1)
    wrapper.unmount()
    vi.advanceTimersByTime(20000)
    expect(calls()).toBe(before + 1)
  })
})
