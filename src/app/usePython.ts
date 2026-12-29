import { useCallback, useEffect, useRef, useState } from 'react'
import type { PythonRequest, PythonResult } from '../engine/python/runtime'
import type { PythonDraft } from '../engine/python/draft'

type Outcome =
  | { state: 'loading' }
  | { state: 'running'; output?: string }
  | { state: 'done'; result: PythonResult }
  | { state: 'failed' }

const unavailable =
  'Python couldn’t load. Check your connection and try Run again. You can still edit and download your files.'

export function usePython(draft: PythonDraft) {
  const worker = useRef<Worker | undefined>(undefined)
  const timer = useRef<number | undefined>(undefined)
  const [job, setJob] = useState<(PythonRequest & Outcome) | undefined>()
  const dispose = useCallback(() => {
    window.clearTimeout(timer.current)
    worker.current?.terminate()
    worker.current = undefined
  }, [])
  useEffect(() => dispose, [dispose])

  // A restored backup or edits in another tab can also change the visible source.
  const stale =
    job &&
    (job.draft.code !== draft.code || job.draft.tests !== draft.tests || job.draft.input !== draft.input)
  const busy = job?.state === 'running' || job?.state === 'loading'
  useEffect(() => {
    if (stale) {
      if (busy) dispose()
      setJob(undefined)
    }
  }, [stale, busy, dispose])

  function stop(problem: string, request: PythonRequest | undefined = job) {
    dispose()
    if (request)
      setJob((current) => {
        const output = current?.state === 'running' ? (current.output ?? '') : ''
        return {
          ...request,
          state: 'done',
          result: {
            ok: false,
            output,
            problem: output ? `${problem} Only partial output is available.` : problem,
          },
        }
      })
  }

  function run(mode: PythonRequest['mode']) {
    if (busy) return
    const request = { mode, draft }
    setJob({ ...request, state: 'loading' })
    try {
      worker.current ??= new Worker(new URL('../engine/python/worker.ts', import.meta.url), {
        type: 'module',
      })
      const current = worker.current
      const failed = () => {
        if (current === worker.current) stop(unavailable, request)
      }
      current.onerror = failed
      current.onmessageerror = failed
      timer.current = window.setTimeout(failed, 60000)
      current.onmessage = ({ data }: MessageEvent<Outcome | { state: 'preview'; output: string }>) => {
        if (current !== worker.current) return
        if (data.state === 'preview') {
          setJob({ ...request, state: 'running', output: data.output })
          return
        }
        window.clearTimeout(timer.current)
        if (data.state === 'failed') return failed()
        if (data.state === 'running')
          timer.current = window.setTimeout(
            () =>
              stop(
                'Stopped after 4 seconds. Check whether a loop can finish or try a smaller input.',
                request,
              ),
            4000,
          )
        setJob({ ...request, ...data })
      }
      current.postMessage(request)
    } catch {
      stop(unavailable, request)
    }
  }
  return {
    job: stale ? undefined : job,
    busy,
    run,
    stop: () => stop('Stopped by you. Run again when you’re ready.'),
  }
}
