import { beforeEach, expect, it, vi } from 'vitest'
import { showAgentPaneUnavailable } from '@/lib/agent-status/presentation/stale-agent-row'
import { focusTerminal } from './open-located-agent-message-sender'
import { callStructuredSessionParty } from './structured-session-restore'
import { focusSenderTerminal } from './focus-sender-terminal'

vi.mock('@/lib/agent-status/presentation/stale-agent-row', () => ({
  showAgentPaneUnavailable: vi.fn()
}))
vi.mock('./open-located-agent-message-sender', () => ({
  focusTerminal: vi.fn(),
  showLookupFailure: vi.fn()
}))
vi.mock('./structured-session-restore', () => ({ callStructuredSessionParty: vi.fn() }))

const sender = { handle: 'term_old', environmentId: 'paired' }

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(focusTerminal).mockImplementationOnce(async (_, __, feedback) => {
    feedback.gone?.()
    return false
  })
})

it('reopens a stale handle once on its own server and focuses the replacement there', async () => {
  vi.mocked(callStructuredSessionParty).mockResolvedValue({
    location: { kind: 'terminal', handle: 'term_new' }
  })
  await focusSenderTerminal(sender, 'paired')
  expect(callStructuredSessionParty).toHaveBeenCalledExactlyOnceWith(
    { kind: 'environment', environmentId: 'paired' },
    'orchestration.partyOpen',
    'term_old',
    []
  )
  expect(vi.mocked(focusTerminal).mock.calls.map(([handle, host]) => [handle, host])).toEqual([
    ['term_old', 'paired'],
    ['term_new', 'paired']
  ])
  expect(showAgentPaneUnavailable).not.toHaveBeenCalled()
})

it('keeps the unavailable notice when the server has no replacement', async () => {
  vi.mocked(callStructuredSessionParty).mockResolvedValue({ location: null })
  await focusSenderTerminal(sender, 'paired')
  expect(focusTerminal).toHaveBeenCalledOnce()
  expect(showAgentPaneUnavailable).toHaveBeenCalledOnce()
})
