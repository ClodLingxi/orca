import { showAgentPaneUnavailable } from '@/lib/agent-status/presentation/stale-agent-row'
import {
  focusTerminal,
  showLookupFailure,
  type LookupFailure
} from './open-located-agent-message-sender'
import { callStructuredSessionParty } from './structured-session-restore'

export async function focusSenderTerminal(
  result: { handle: string; environmentId?: string | null },
  environmentId: string | null,
  name?: string
): Promise<void> {
  const lookupFailure = (failure: LookupFailure) => showLookupFailure(failure, name)
  let gone = false
  await focusTerminal(result.handle, environmentId, {
    lookupFailure,
    gone: () => {
      gone = true
    }
  })
  if (!gone) {
    return
  }
  if (result.environmentId) {
    // The paired server owns the terminal resource but has no local Dispatch for it.
    const target = { kind: 'environment', environmentId: result.environmentId } as const
    const reply = await callStructuredSessionParty(
      target,
      'orchestration.partyOpen',
      result.handle,
      []
    ).catch(() => null)
    const location = reply?.location
    if (location?.kind === 'terminal' && !location.environmentId) {
      await focusTerminal(location.handle, result.environmentId, { lookupFailure })
      return
    }
  }
  showAgentPaneUnavailable()
}
