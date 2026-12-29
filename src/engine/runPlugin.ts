import { validFeedback, type LiveCheck } from './plugin'
import type { Feedback } from './types'

/** One worker per submission. Failures are distinct from a completed, incorrect answer. */
export function runPlugin(check: LiveCheck, answer: string, signal: AbortSignal) {
  return new Promise<Feedback>((resolve, reject) => {
    signal.throwIfAborted()
    const worker = check.worker()
    let started = false
    let settled = false
    const finish = (result?: Feedback) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      signal.removeEventListener('abort', cancel)
      worker.terminate()
      if (result) resolve(result)
      else reject(new Error('Check unavailable'))
    }
    const cancel = () => finish()
    signal.addEventListener('abort', cancel, { once: true })
    let timer = setTimeout(cancel, 60_000)
    worker.onerror = cancel
    worker.onmessageerror = cancel
    worker.onmessage = ({ data }) => {
      if (settled) return
      if (data?.state === 'running' && !started) {
        started = true
        clearTimeout(timer)
        timer = setTimeout(cancel, 4000)
      } else if (started && data?.state === 'done' && data.result !== undefined) {
        try {
          const result = check.feedback(data.result)
          finish(validFeedback(result) ? result : undefined)
        } catch {
          cancel()
        }
      } else if (data?.state !== 'preview') cancel()
    }
    try {
      worker.postMessage(check.request(answer))
    } catch {
      cancel()
    }
  })
}
