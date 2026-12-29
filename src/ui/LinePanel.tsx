import { ListEnd, Undo2 } from 'lucide-react'
import { useRef } from 'react'
import { type Line, runLine } from '../engine/line'
import { Lab } from './Lab'
import type { PuzzleProps } from './Puzzle'
import './line.css'

type Props = PuzzleProps & { a: Line }
export function LineScene({ a, answer, solved, change }: Props) {
  const { mode, output, entered, issue, waiting, log, pause } = runLine(a, answer)
  const next = mode === 'stack' ? waiting.length - 1 : 0
  return (
    <Lab title="Waiting room" subtitle={`${a.space} places`} icon={<ListEnd size={20} aria-hidden />}>
      <div className="line-entries">
        <span>Arrivals</span>
        <p>
          {a.arrivals.map((item, i) => (
            <span key={item} data-done={i < entered}>
              {item}
            </span>
          ))}
        </p>
      </div>
      <div className="line-buffer" aria-live="polite">
        <div className="strip-hint">
          {mode === 'stack'
            ? 'Stack · newest leaves first'
            : mode === 'queue'
              ? 'Queue · oldest leaves first'
              : 'Select a rule below'}
        </div>
        <div className="line-slots">
          {Array.from({ length: a.space }, (_, i) => {
            const id = `Slot ${i + 1}`
            return (
              <span key={id} data-next={i === next && !!waiting[i]}>
                {waiting[i] ?? '·'}
                {i === next && !!waiting[i] && (
                  <small>{pause || entered < a.load ? 'Wait' : 'Out ↑'}</small>
                )}
              </span>
            )
          })}
        </div>
      </div>
      <div className="line-result" aria-live="polite">
        <div>
          <span>Goal</span>
          <b>{a.goal.join(' → ')}</b>
        </div>
        <div>
          <span>Removed</span>
          <b>{output.join(' → ') || '—'}</b>
        </div>
        {(issue || pause) && <p>{issue || pause}</p>}
      </div>
      <div className="probe-tools">
        <span>{log.map((s) => (s === '+' ? '+' : '−')).join(' ') || 'No moves yet'}</span>
        <button
          type="button"
          disabled={!log.length || solved}
          onClick={() => change([mode, ...log.slice(0, -1)].join(' '))}
        >
          <Undo2 size={16} aria-hidden /> Undo move
        </button>
      </div>
    </Lab>
  )
}
export function LineInput({ a, answer, change, solved, checked }: Props) {
  const { mode, log, issue, entered, output, divergence } = runLine(a, answer)
  const selected = useRef<HTMLButtonElement>(null)
  const stop = solved || !!issue || !mode || output.length === a.arrivals.length
  return (
    <>
      <fieldset className="lab-pick">
        <legend>Removal rule</legend>
        <div className="lab-buttons">
          {['Queue', 'Stack'].map((name) => (
            <button
              key={name}
              type="button"
              disabled={solved}
              aria-pressed={mode === name.toLowerCase()}
              ref={mode === name.toLowerCase() ? selected : null}
              onClick={() => change([name.toLowerCase(), ...log].join(' '))}
            >
              {name}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className="lab-pick">
        <legend>{issue ? 'Undo the stopped move' : 'Next move'}</legend>
        <div className="lab-buttons">
          <button
            type="button"
            disabled={stop || entered === a.arrivals.length}
            onClick={() => change(`${answer} +`)}
          >
            {a.arrivals[entered] ? `Add ${a.arrivals[entered]}` : 'All added'}
          </button>
          <button type="button" disabled={stop} onClick={() => change(`${answer} -`)}>
            Remove
          </button>
        </div>
      </fieldset>
      {checked && !solved && divergence && (
        <button
          type="button"
          className="bare"
          onClick={() => {
            change(divergence.prefix)
            requestAnimationFrame(() => selected.current?.focus())
          }}
        >
          <Undo2 size={16} aria-hidden /> Undo from removal {divergence.removal}
        </button>
      )}
    </>
  )
}
