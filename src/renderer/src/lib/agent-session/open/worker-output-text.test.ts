import { expect, it } from 'vitest'
import { workerOutputText } from './worker-output-text'

it('never shows another dispatch’s output, including legacy terminal replies', () => {
  const reply = {
    dispatchId: 'first',
    terminal: {
      handle: 'term',
      status: 'exited' as const,
      tail: ['saved output'],
      truncated: false,
      nextCursor: null
    }
  }
  expect(workerOutputText('second', reply)).toBeNull()
  expect(workerOutputText('first', reply)).toBe('saved output')
})

it('renders archived transcript blocks without interpreting markup', () => {
  expect(
    workerOutputText('first', {
      dispatchId: 'first',
      source: 'transcript',
      sourceIdentity: 'session',
      provider: 'codex',
      transcript: {
        messages: [
          {
            id: 'm',
            timestamp: null,
            source: 'transcript',
            role: 'assistant',
            blocks: [{ type: 'text', text: '<done>' }]
          }
        ],
        nextCursor: 'next',
        limited: false,
        returnedMessageCount: 1
      },
      status: { worker: 'done', terminal: 'exited' },
      cursor: 'next',
      fallbackReason: null,
      warnings: [],
      archived: true
    })
  ).toBe('[assistant] <done>')
})
