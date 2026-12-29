import { Check, FilePenLine, StepForward, Terminal } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import {
  maxPrediction,
  type PyLab,
  type PyLabResult,
  pyLabRun,
  pyLabTrace,
  pyLabValues,
  pyLabLocation,
} from '../engine/pyLab'
import { Choices, Lab, TryCase } from './Lab'
import type { PuzzleProps } from './Puzzle'
import { Listing, Trace } from './Workbench'
import './pyLab.css'

type Props = PuzzleProps & { a: PyLab }

function Printout({ a, result }: { a: PyLab; result: PyLabResult }) {
  if (typeof result === 'string') return <code>{result || '(nothing)'}</code>
  return (
    <code className="py-error">
      {result.output && `${result.output}\n`}
      {result.error} on {pyLabLocation(a, result.line)}
    </code>
  )
}

function Cases({ a, results, solved }: { a: PyLab; results?: PyLabResult[]; solved: boolean }) {
  if (!results && !solved && !a.cases.some((c) => c.run)) return null
  return (
    <ul className="py-cases">
      {a.cases.map(({ label, run, output }, i) => (
        <li key={label}>
          <div className="py-call">
            <strong>{label}</strong>
            {run && <code>{run}</code>}
          </div>
          {results ? (
            <div className="py-case-output" aria-live="polite" aria-atomic="true">
              <span>
                <span className="sr-only">{label} · </span>
                {typeof results[i] === 'string' ? 'Printed' : 'Stopped'}{' '}
                <Printout a={a} result={results[i]} />
              </span>
              <span>
                Target <code>{output}</code>
              </span>
              {results[i] === output && (
                <span className="py-match">
                  <Check size={18} aria-hidden />
                  <span className="sr-only">Match</span>
                </span>
              )}
            </div>
          ) : (
            solved && (
              <div className="py-case-output">
                <span>
                  Printed <code>{output}</code>
                </span>
              </div>
            )
          )}
        </li>
      ))}
    </ul>
  )
}

export function PyLabScene({ a, answer, checked, help, solved, workshop }: Props) {
  const [index, pick] = useState<number>()
  const build = a.mode === 'build'
  const values = pyLabValues(a, answer)
  const choices = build ? values : undefined
  const results = choices && pyLabRun(a, choices)
  const canReplay = !build && (checked || solved || help >= 2)
  const trace = canReplay && index !== undefined && pyLabTrace(a, index)
  const trial = a.cases[index ?? 0]
  const firstMismatch = a.cases.findIndex((c, i) => c.output !== values?.[i])
  // Reset preview can reopen the same task with no hints or submitted answers.
  useEffect(() => {
    if (!canReplay) pick(undefined)
  }, [canReplay])
  return (
    <Lab
      icon={<Terminal size={19} aria-hidden />}
      title="Python"
      subtitle={build ? 'Recorded runs' : solved ? 'Your prediction' : 'Predict the output'}
      theme="iris"
    >
      {canReplay && (
        <button
          type="button"
          className="py-replay"
          aria-expanded={!!trace}
          onClick={() => pick(trace ? undefined : Math.max(0, firstMismatch))}
        >
          <StepForward size={17} aria-hidden />
          {trace ? 'Hide recorded steps' : 'Show recorded steps'}
        </button>
      )}
      {trace ? (
        <>
          {a.cases.length > 1 && (
            <TryCase
              index={index ?? 0}
              pick={pick}
              labels={a.cases.map((c) => c.label)}
              title="Replay case"
            />
          )}
          <Trace
            key={index}
            label="Printed so far"
            recorded
            show
            trace={trace}
            code={trial.run ? `${a.code}\n${trial.run}` : a.code}
          />
        </>
      ) : (
        <Listing code={a.code} slots={choices} />
      )}
      {a.notes?.map((note) => (
        <p className="py-note" key={note}>
          {note}
        </p>
      ))}
      {!trace && <Cases a={a} results={results} solved={solved} />}
      {solved && workshop && (
        <a className="py-workshop" href={workshop}>
          <FilePenLine size={17} aria-hidden />
          Edit in Python workshop
        </a>
      )}
    </Lab>
  )
}

export function PyLabInput({ a, answer, change, solved }: Props) {
  const prefix = useId()
  const values = pyLabValues(a, answer)
  if (!values)
    return <p className="input-target">We couldn’t restore this program. Try reopening the lesson.</p>
  const edit = (index: number, value: string) =>
    change(JSON.stringify(values.map((old, i) => (i === index ? value : old))))
  if (a.mode === 'build')
    return (
      <div className="py-choices">
        {a.slots?.map(({ label, options }, i) => (
          <Choices
            key={label}
            label={label}
            options={options}
            value={values[i]}
            disabled={solved}
            onPick={(value) => edit(i, value)}
          />
        ))}
      </div>
    )
  return (
    <div className="code-input py-predictions">
      {a.cases.map(({ label, output }, i) => {
        const lines = output.split('\n').length
        const props = {
          id: `${prefix}-case-${i}`,
          autoCapitalize: 'none',
          autoComplete: 'off',
          autoCorrect: 'off',
          spellCheck: false,
          maxLength: maxPrediction,
          value: values[i],
          disabled: solved,
        }
        return (
          <label className="field" key={label} htmlFor={props.id}>
            {label}
            {lines > 1 ? (
              <textarea
                {...props}
                rows={Math.min(lines, 6)}
                placeholder="One printed line per row"
                onChange={(event) => edit(i, event.target.value)}
              />
            ) : (
              <input
                {...props}
                placeholder="What prints?"
                onChange={(event) => edit(i, event.target.value)}
              />
            )}
          </label>
        )
      })}
    </div>
  )
}
