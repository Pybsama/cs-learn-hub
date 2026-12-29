import type { EditorProps } from '../../engine/plugin'
import { usePython } from '../../app/usePython'

function RunProgram({ answer }: { answer: string }) {
  const { job, busy, run, stop } = usePython({ code: answer, tests: '', input: '', notes: '' })
  return (
    <>
      <button type="button" className="secondary" onClick={() => (busy ? stop() : run('program'))}>
        {busy ? 'Stop' : 'Run program'}
      </button>
      <pre role="status">
        {job?.state === 'done' ? (job.result.problem ?? job.result.output) : busy ? 'Running…' : ''}
      </pre>
    </>
  )
}

export default function Editor({ answer, change, locked, exercise }: EditorProps) {
  if (exercise === 'seats')
    return (
      <fieldset className="plugin-options">
        <legend className="sr-only">Free seats</legend>
        {['2', '3', '5', '8'].map((value) => (
          <button
            key={value}
            type="button"
            className={answer === value ? 'primary' : 'secondary'}
            aria-pressed={answer === value}
            disabled={locked}
            onClick={() => change(value)}
          >
            {value} seats
          </button>
        ))}
      </fieldset>
    )
  const program = !exercise || exercise === 'fits'
  return (
    <>
      <label className="plugin-editor">
        {program ? 'Python program' : 'Number of seats or passengers'}
        <textarea
          data-plugin-answer=""
          rows={program ? 7 : 2}
          spellCheck={false}
          autoCapitalize="off"
          readOnly={locked}
          value={answer}
          onChange={(event) => change(event.target.value)}
        />
      </label>
      {!exercise && <RunProgram answer={answer} />}
    </>
  )
}
