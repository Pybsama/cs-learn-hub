import { useLayoutEffect, useRef, useState } from 'react'
import { accepts } from '../engine/plugin'
import { exerciseFor, checkPlugin } from '../engine/plugins'
import { runPlugin } from '../engine/runPlugin'
import type { Task } from '../engine/types'
import type { Action, Book, Run } from '../progress/book'

type Props = { task: Task; run: Run; book: Book; act: (action: Action) => void }

export function PluginSubmit({ task, run, book, act }: Props) {
  const active = useRef<AbortController | null>(null)
  const [busy, setBusy] = useState(false)
  const [notice, report] = useState('')
  // A changed book also covers a hint, cross-tab edit, or restored backup.
  // biome-ignore lint/correctness/useExhaustiveDependencies: invalidate the worker when the submitted record changes
  useLayoutEffect(() => {
    setBusy(false)
    report('')
    return () => {
      active.current?.abort()
      active.current = null
    }
  }, [book, task])
  if (task.activity.kind !== 'plugin') return null
  const activity = task.activity
  const exercise = exerciseFor(activity)
  function stop() {
    active.current?.abort()
    active.current = null
    setBusy(false)
    report('Stopped. No attempt was recorded.')
  }
  async function submit() {
    if (active.current) return
    if (!accepts(exercise, run.answer)) {
      report('Check the answer format and try again.')
      return
    }
    const request = new AbortController()
    active.current = request
    report('')
    try {
      if (exercise.live) {
        setBusy(true)
        const feedback = await runPlugin(exercise.live, run.answer, request.signal)
        if (active.current === request) act({ type: 'checked', snapshot: run, book, feedback })
      } else {
        act({ type: 'checked', snapshot: run, book, feedback: checkPlugin(activity, run.answer) })
      }
    } catch {
      if (active.current === request)
        report('The check couldn’t finish. Try again. No attempt was recorded.')
    } finally {
      if (active.current === request) {
        active.current = null
        setBusy(false)
      }
    }
  }
  return (
    <>
      <button type="button" className="primary" disabled={busy} onClick={submit}>
        {busy ? 'Checking…' : task.action}
      </button>
      {busy && (
        <button type="button" className="secondary" onClick={stop}>
          Stop check
        </button>
      )}
      {notice && (
        <p role="status" className="note notice">
          {notice}
        </p>
      )}
    </>
  )
}
