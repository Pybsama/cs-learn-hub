import { useState } from 'react'
import { TextCursorInput } from 'lucide-react'
import { type PyInput, inputChoices, runPyInput } from '../engine/pyInput'
import type { PuzzleProps } from './Puzzle'
import { Lab, Choices, TextEntry, TryCase } from './Lab'
import { Trace } from './Workbench'
import './pyInput.css'

type Props = PuzzleProps & { a: PyInput }
export function PyInputScene({ a, answer, help, solved, checked }: Props) {
  const [input, pick] = useState(0)
  const [trial, setTrial] = useState('')
  const edit = a.mode === 'edit'
  const text = a.cases[input]?.[0] ?? trial
  const plan = edit ? answer : a.starter
  const trace = runPyInput(a.action, plan, text)
  return (
    <Lab
      icon={<TextCursorInput size={19} aria-hidden />}
      title="Python input"
      subtitle="Simulation"
      theme="iris"
    >
      {edit ? (
        <div className="input-preview">
          <TryCase
            index={input}
            pick={pick}
            title="Test entry"
            labels={[...a.cases.map(([s]) => JSON.stringify(s)), 'My text']}
          />
          <label className="trace-choose">
            Try your own text
            <input
              value={trial}
              maxLength={12}
              autoCorrect="off"
              autoCapitalize="none"
              autoComplete="off"
              spellCheck={false}
              placeholder="Unsaved"
              onChange={(e) => {
                setTrial(e.target.value)
                pick(a.cases.length)
              }}
            />
          </label>
          <div className="input-run" aria-live="polite">
            <span>
              Input <code>{JSON.stringify(text)}</code>
            </span>
            <span>
              {trace.fault ? 'Stops' : 'Prints'}{' '}
              <code>{trace.fault ?? JSON.stringify(trace.output)}</code>
            </span>
          </div>
        </div>
      ) : (
        <div className="lab-screen">Input · {JSON.stringify(text)}</div>
      )}
      <Trace
        key={JSON.stringify([plan, text])}
        show={edit || help > 1 || solved || checked}
        trace={trace}
        code={trace.code}
        label="Printed so far"
      />
    </Lab>
  )
}
export function PyInputInput(props: Props) {
  const { a, answer, change, solved } = props
  if (a.mode === 'predict')
    return <TextEntry {...props} label="Printout or error name" placeholder="No quotation marks" />
  const parts = answer.split(' ')
  return (
    <>
      {inputChoices.map(
        ({ label, codes, options }, i) =>
          (!a.fields || a.fields.includes(i)) && (
            <Choices
              key={label}
              label={label}
              value={options[codes.indexOf(parts[i])]}
              options={options}
              disabled={solved}
              onPick={(value) =>
                change(
                  parts.map((part, k) => (k === i ? codes[options.indexOf(value)] : part)).join(' '),
                )
              }
            />
          ),
      )}
      <p className="input-target">
        Try your own text in the simulator. The check uses the {a.cases.length} supplied entries.
      </p>
    </>
  )
}
