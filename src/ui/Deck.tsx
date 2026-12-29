import { RotateCcw, Undo2 } from 'lucide-react'
import { type Deck, program, steps } from '../engine/sequence'
import type { PuzzleProps } from './Puzzle'
import './deck.css'

type Props = Pick<PuzzleProps, 'answer' | 'solved' | 'change'> & { a: Deck; stopped?: boolean }
export function Instructions({ a, answer, change, solved, stopped }: Props) {
  const list = steps(answer)
  const full = list.length >= a.limit
  return (
    <fieldset className="lab-pick deck">
      <legend>
        {stopped
          ? 'Undo the stopped step to continue'
          : full
            ? 'At the step limit'
            : 'Add an instruction'}
      </legend>
      <div className="lab-buttons">
        {a.commands.map((cmd) => (
          <button
            key={cmd}
            type="button"
            disabled={solved || full || stopped}
            aria-label={`Add ${cmd}`}
            onClick={() => change(program([...list, cmd]))}
          >
            {cmd}
          </button>
        ))}
      </div>
    </fieldset>
  )
}
export function Timeline({ a, answer, change, solved, stopped }: Props) {
  const list = steps(answer)
  const start = program(a.starter ?? [])
  return (
    <div className="timeline">
      <div className="probe-tools">
        <span>
          {list.length} / {a.limit} steps
        </span>
        <div>
          <button
            type="button"
            disabled={solved || !list.length}
            onClick={() => change(program(list.slice(0, -1)))}
          >
            <Undo2 size={16} aria-hidden />
            Undo step
          </button>
          <button
            type="button"
            disabled={solved || answer === start}
            onClick={() => change(start)}
            aria-label="Restore starting steps"
            title="Restore starting steps"
          >
            <RotateCcw size={16} aria-hidden />
          </button>
        </div>
      </div>
      {list.length > 0 && (
        <ol>
          {list.map((cmd, i) => {
            const key = i + 1
            return (
              <li key={key} className={stopped && i === list.length - 1 ? 'invalid' : ''}>
                <span>{i + 1}</span> {cmd}
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}
