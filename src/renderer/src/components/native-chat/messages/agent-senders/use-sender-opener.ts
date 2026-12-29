import { useContext } from 'react'
import type {
  AgentMessageSender,
  AgentMessageSource
} from '#shared/agent-session/journal/agent-session-message-source'
import type { RuntimeClientTarget } from '#shared/remote-runtime/host-catalog/runtime-client-target'
import { ConfirmationDialogContext } from '@/lib/confirmation/confirmation-dialog-context'
import { useTranslate } from '@/i18n/use-translate'
import {
  openAgentMessageSender,
  openOrchestrationDispatch
} from '@/lib/agent-session/open/open-agent-message-sender'
import { structuredSessionOpenFeedback } from '@/lib/agent-session/open/activate-ai-vault-structured-session'
import { showAgentPaneUnavailable } from '@/lib/agent-status/presentation/stale-agent-row'
import { workerOutputText } from '@/lib/agent-session/open/worker-output-text'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import { useAgentMessageSenderOpens } from './native-chat-agent-message-sender-view'

export function useSenderOpener(
  from: AgentMessageSource,
  sender: AgentMessageSender,
  worktreeId: string | null,
  target: RuntimeClientTarget | undefined,
  dispatchId: string | undefined,
  name: string | null
): (() => void) | null {
  const t = useTranslate()
  const confirm = useContext(ConfirmationDialogContext)
  const opens = useAgentMessageSenderOpens(sender, worktreeId, target, dispatchId)
  const address = sender.party.address
  const dispatch = address.startsWith('dispatch:')
    ? address.slice('dispatch:'.length)
    : sender.host && dispatchId
  if (!dispatch || !confirm || !target || sender.teammate) {
    return opens && worktreeId
      ? () => void openAgentMessageSender(from, sender, worktreeId, target, dispatchId, name)
      : null
  }

  const title = name || sender.name || dispatch
  // The chat host pins the pairing for this Dispatch. Never route by the sender's display label.
  const ended = async () => {
    try {
      const reply = await callRuntimeRpc(target, 'orchestration.workerRead', {
        dispatch,
        source: 'auto'
      })
      const description = workerOutputText(dispatch, reply)
      if (description) {
        void confirm({
          title,
          description,
          descriptionClassName:
            'max-h-[60vh] overflow-auto whitespace-pre-wrap break-words select-text font-mono text-chat-code',
          acknowledgeOnly: true,
          confirmLabel: t('common.close', 'Close')
        })
        return
      }
    } catch {
      // Older hosts may have no saved output.
    }
    showAgentPaneUnavailable()
  }
  return () =>
    void openOrchestrationDispatch(`dispatch:${dispatch}`, title, target, {
      open: { ...structuredSessionOpenFeedback, ended: () => void ended() }
    })
}
