import { useId, useRef, useState, type ReactNode } from 'react'
import { ArrowRight, ChevronLeft, FastForward, Terminal, RotateCcw } from 'lucide-react'
import { type Program, inputsText, sweep } from '../engine/code/activity'
import { type Execution, instantiate, runC } from '../engine/code/machine'
import type { PuzzleProps } from './Puzzle'
import './workbench.css'

type Props = PuzzleProps & { program: Program }

function paint(text: string) {
  const fragments = text.split(
    /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b(?:printf|int|void|double|if|else|return|for|print|range|in|def|except|try|len|input|False|None|True|and|as|assert|break|class|continue|elif|finally|from|global|import|is|lambda|not|or|pass|raise|while|with|yield|SELECT|FROM|WHERE|ORDER|BY|ASC|DESC|AS|INNER|LEFT|JOIN|COUNT|GROUP|HAVING|ON|AND|NULL|IS|NOT|DISTINCT)\b|\b\d+(?:\.\d+)?\b)/g,
  )
  let offset = 0
  return fragments.map((word, i) => {
    offset += word.length
    if (i % 2 === 0) return word
    return (
      <span
        key={offset}
        className={
          /^["']/.test(word) ? 'source-string' : /^\d/.test(word) ? 'source-number' : 'source-op'
        }
      >
        {word}
      </span>
    )
  })
}

function paintSlots(text: string, slots: string[]) {
  let offset = 0
  return text.split(/\{\{(\d+)\}\}/g).map((part, i) => {
    offset += part.length
    return i % 2 === 0 ? paint(part) : <mark key={offset}>{slots[Number(part)]}</mark>
  })
}

export function Listing({
  code,
  highlight,
  fill,
  slots,
}: {
  code: string
  highlight?: number
  fill?: string
  slots?: string[]
}) {
  return (
    <div className="listing">
      {code.split('\n').map((text, i) => {
        const number = i + 1
        const [before, after] = fill === undefined ? [text] : text.split('?')
        return (
          <div
            className="source-line"
            key={number}
            data-current={highlight === i}
            aria-current={highlight === i ? 'step' : undefined}
          >
            <span aria-hidden>{number}</span>
            <code>
              {slots ? paintSlots(before, slots) : paint(before)}
              {after !== undefined && (
                <>
                  <mark>{fill || '…'}</mark>
                  {paint(after)}
                </>
              )}
            </code>
          </div>
        )
      })}
    </div>
  )
}

export function Trace({
  show,
  code,
  trace,
  fill,
  extra,
  recorded = false,
  label = 'Output',
}: {
  extra?: (step: number) => ReactNode
  recorded?: boolean
  label?: string
  show: boolean
  code: string
  trace: Execution
  fill?: string
}) {
  const [cursor, seek] = useState(0)
  const size = trace.frames.length
  const frame = trace.frames[cursor - 1]
  const next = () => seek(cursor + 1)
  const back = recorded ? 'Back one step' : 'Back one line'
  return (
    <>
      <Listing code={code} highlight={frame?.line} fill={fill} />
      {extra?.(cursor)}
      {show ? (
        <>
          <div className="trace-state" aria-live="polite" aria-atomic="true">
            <div className="trace-count">
              <b>{frame?.scope ?? trace.frames[0]?.scope ?? 'main'}</b>{' '}
              {frame ? `· line ${frame.line + 1}` : ''}
              <span>
                {cursor} / {size}
              </span>
            </div>
            {frame?.stack && frame.stack.length > 1 && (
              <div className="trace-stack">
                Active calls <code>{frame.stack.join(' → ')}</code>
              </div>
            )}
            <div className="trace-vars">
              {frame &&
                Object.entries(frame.locals).map(([name, value]) => (
                  <code key={name}>
                    {name} = {value}
                  </code>
                ))}
              {(!frame || !Object.keys(frame.locals).length) && (
                <span>{recorded ? 'No values shown at this step' : 'No local values yet'}</span>
              )}
            </div>
            <p>
              {frame?.note ??
                (recorded
                  ? 'Step through selected lines from a recorded run. Watch the local values and printed text.'
                  : 'Step forward to see what each line does.')}
            </p>
            <div className="trace-result">
              {label} <code className="trace-out">{frame?.output || '—'}</code>
            </div>
            {cursor === size && trace.error && <p className="trace-error">{trace.error}</p>}
          </div>
          <div className="trace-tools">
            <button
              type="button"
              aria-label="Rewind"
              title="Rewind"
              disabled={!cursor}
              onClick={() => seek(0)}
            >
              <RotateCcw size={17} aria-hidden />
            </button>
            <button
              type="button"
              aria-label={back}
              title={back}
              disabled={!cursor}
              onClick={() => seek(cursor - 1)}
            >
              <ChevronLeft size={20} aria-hidden />
            </button>
            <button type="button" className="step" disabled={cursor === size} onClick={next}>
              Step <ArrowRight size={17} aria-hidden />
            </button>
            <button
              type="button"
              aria-label="Run to end"
              title="Run to end"
              disabled={cursor === size}
              onClick={() => seek(size)}
            >
              <FastForward size={17} aria-hidden />
            </button>
          </div>
        </>
      ) : (
        <p className="trace-predict">Check your prediction or use a guided step to reveal the trace.</p>
      )}
    </>
  )
}

function RangeTest({
  result,
  current,
  pick,
  checked,
}: {
  result: NonNullable<ReturnType<typeof sweep>>
  current: number
  pick: (value: number) => void
  checked: boolean
}) {
  const { name, first, last, difference, groups, values } = result
  const slider = useRef<HTMLInputElement>(null)
  const peak = Math.max(1, ...values.map((v) => Math.abs(Number(v.output))))
  const item = values[current - first]
  const show = (value: string) => value || 'nothing'
  return (
    <div className="range-test">
      <label>
        <span>
          Try {name} <b>{current}</b>
        </span>
        <span aria-hidden="true">{item.error ? 'Stopped' : `Prints ${show(item.output)}`}</span>
        <input
          ref={slider}
          type="range"
          aria-label={`Try ${name}`}
          aria-valuetext={`${current}, ${item.error ? 'program stops' : `prints ${show(item.output)}`}`}
          min={first}
          max={last}
          step="1"
          value={current}
          onChange={(e) => pick(Number(e.target.value))}
        />
      </label>
      <div className="range-marks" aria-hidden>
        {values.map(({ input, output, error }) => (
          <i
            key={input}
            data-height={error ? 'error' : output === '0' ? 'zero' : 'on'}
            style={error ? undefined : { height: 4 + (14 * Math.abs(Number(output))) / peak }}
            data-here={input === current}
          />
        ))}
      </div>
      <div className="range-limits" aria-hidden>
        <span>{first}</span>
        <span>{last}</span>
      </div>
      <div className="range-outputs">
        <span>Your rule</span>
        {groups.length > 6 ? (
          <span>{groups.length - 1} changes. Slide to inspect each input.</span>
        ) : (
          groups.map(({ from, to, output }) => (
            <code key={from} data-here={from <= current && current <= to}>
              {from}
              {from !== to ? `–${to}` : ''} → {show(output)}
            </code>
          ))
        )}
      </div>
      {checked && difference !== undefined && difference !== current && (
        <button
          type="button"
          className="range-difference"
          onClick={() => {
            pick(difference)
            slider.current?.focus()
          }}
        >
          Try {name} = {difference}
        </button>
      )}
    </div>
  )
}
export function CodeScene({ program: a, task, answer, checked, help, solved }: Props) {
  const [index, pick] = useState(0)
  const edit = a.mode === 'edit'
  const inputs = a.cases[index].inputs
  const code = instantiate(a.source, inputs)
  const fill = edit ? answer : undefined
  const result = sweep(a, answer)
  const calculations: string[] = []
  const trace = runC(a.source, inputs, fill, result ? (step) => calculations.push(step) : undefined)
  const show = edit || task.role === 'explore' || task.role === 'guide' || checked || help > 1 || solved
  return (
    <div className="scene workbench">
      <div className="trace-heading">
        <span className="bench-title">
          <Terminal size={20} aria-hidden />C workbench
        </span>
        <span className="bench-label">Small simulation</span>
      </div>
      {result ? (
        <RangeTest
          result={result}
          current={inputs[result.name]}
          pick={(value) => pick(a.cases.findIndex((c) => c.inputs[result.name] === value))}
          checked={checked}
        />
      ) : (
        edit && (
          <label className="trace-choose">
            Try inputs
            <select value={index} onChange={(e) => pick(Number(e.target.value))}>
              {a.cases.map(({ inputs }, i) => (
                <option key={inputsText(inputs)} value={i}>
                  {inputsText(inputs)}
                </option>
              ))}
            </select>
          </label>
        )
      )}
      {result && (calculations.length > 0 || trace.error) && (
        <div className="test-calculations" aria-live="polite" aria-atomic="true">
          <span>Inside the test</span>
          {calculations.length > 0 && <code>{calculations.join('\n')}</code>}
          {trace.error && <p>{trace.error}</p>}
        </div>
      )}
      <Trace key={JSON.stringify([index, fill])} show={show} code={code} fill={fill} trace={trace} />
    </div>
  )
}

export function CodeInput({ program: a, answer, change, solved }: Props) {
  const edit = a.mode === 'edit'
  const id = useId()
  const Entry = a.interval ? 'textarea' : 'input'
  return (
    <div className="code-input">
      <label className="field" htmlFor={id}>
        {edit ? 'Expression for the highlighted gap' : 'Your predicted output'}
        <Entry
          id={id}
          rows={a.interval ? 2 : undefined}
          enterKeyHint="done"
          autoCapitalize="none"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          maxLength={100}
          disabled={solved}
          value={answer}
          onChange={(e) => change(e.target.value.replace(/[\r\n]/g, ' '))}
          onKeyDown={(e) => {
            if (a.interval && e.key === 'Enter' && !e.nativeEvent.isComposing) {
              e.preventDefault()
              e.currentTarget.form?.requestSubmit()
            }
          }}
          placeholder={edit ? 'Type an expression' : 'Enter what prints'}
        />
      </label>
      {edit && (
        <div className="edit-info">
          <span>Checked on {a.cases.length} inputs</span>
          <button
            type="button"
            className="bare"
            disabled={solved || answer === a.starter}
            onClick={() => change(a.starter)}
          >
            <RotateCcw size={15} aria-hidden /> Restore
          </button>
        </div>
      )}
    </div>
  )
}
