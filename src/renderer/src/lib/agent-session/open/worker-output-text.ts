import { formatWorkerTranscriptMessage } from '#shared/native-chat/transcript/worker-transcript-text'
import type { OrchestrationWorkerReadResult } from '#shared/orchestration/workers/orchestration-worker-output'
import type { LegacyWorkerReadResult } from '#shared/orchestration/workers/orchestration-worker-view-results'

export function workerOutputText(
  dispatch: string,
  reply: OrchestrationWorkerReadResult | LegacyWorkerReadResult
): string | null {
  if (reply.dispatchId !== dispatch) {
    return null
  }
  const text =
    'transcript' in reply
      ? reply.transcript.messages
          .flatMap((message) => formatWorkerTranscriptMessage(message) ?? [])
          .join('\n\n')
      : reply.terminal.tail.join('\n')
  return text.trim() ? text : null
}
