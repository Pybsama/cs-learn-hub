import { Repeat2 } from 'lucide-react'
import type { PuzzleProps } from './Puzzle'
import { Lab, TextEntry, Choices } from './Lab'
import { Listing, Trace } from './Workbench'
import { type PyLoop, loopFields, runPyLoop } from '../engine/pyLoop'

type Props = PuzzleProps & { a: PyLoop }
export function PyLoopScene({ a, answer, checked, help, solved, task }: Props) {
  const edit = a.mode === 'edit'
  const plan = edit ? answer : a.starter
  const trace = runPyLoop(a.body, plan)
  const reveal = edit || checked || solved || help > 1 || task.role === 'guide'
  return (
    <Lab icon={<Repeat2 size={20} aria-hidden />} title="Python loop" subtitle="Simulation">
      {a.fromC && (
        <div>
          <div className="strip-hint">Translate from C</div>
          <Listing code={a.fromC} />
        </div>
      )}
      {a.fromC && <div>Python</div>}
      {trace.error ? (
        <Listing code={trace.code} />
      ) : (
        <Trace key={plan} label="Printed so far" show={reveal} code={trace.code} trace={trace} />
      )}
    </Lab>
  )
}
export function PyLoopInput(props: Props) {
  const { a, answer, change, solved } = props
  if (a.mode === 'predict')
    return (
      <TextEntry
        {...props}
        label="What gets printed?"
        placeholder="In order, separated by spaces"
        info="Use spaces for new lines."
      />
    )
  const { args, inside } = loopFields(answer)
  const live = runPyLoop(a.body, answer)
  return (
    <>
      <TextEntry
        {...props}
        label="Numbers inside range( )"
        placeholder="start, stop, step"
        answer={args}
        starter={loopFields(a.starter).args}
        info="stop  ·  start, stop  ·  start, stop, step"
        characters={26}
        change={(s) => change((inside ? 'in ' : 'out ') + s)}
      />
      {a.body !== 'print' && (
        <Choices
          label="Position of the last print"
          options={['Inside the loop', 'After the loop']}
          value={inside ? 'Inside the loop' : 'After the loop'}
          disabled={solved}
          onPick={(v) => change((v === 'Inside the loop' ? 'in ' : 'out ') + args)}
        />
      )}
      <div className="lab-result py-output" aria-live="polite">
        {live.error ?? (
          <>
            <span>{live.values.length ? 'Printout' : 'No turns'}</span>
            <code>{live.output || '—'}</code>
          </>
        )}
      </div>
    </>
  )
}
