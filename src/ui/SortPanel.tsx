import { ArrowUpDown, Undo2 } from 'lucide-react'
import { type Sort, type Move, moveNames, moves, pass, sortExample } from '../engine/sort'
import type { PuzzleProps } from './Puzzle'
import { Lab } from './Lab'
import './sort.css'
type Props = PuzzleProps & { a: Sort }
function Crates({
  label,
  values,
  pair = [],
  origins = [],
}: {
  label: string
  values: number[]
  pair?: number[]
  origins?: string[]
}) {
  return (
    <div className="sort-row" role="img" aria-label={`${label} ${values.join(' ') || 'empty'}`}>
      {values.length ? (
        values.map((v, i) => {
          const place = label + i
          return (
            <div key={place} className="sort-crate" data-compare={pair.includes(i)}>
              <b>{v}</b>
              <small>{origins[i] ?? (pair.includes(i) ? '▲' : '')}</small>
            </div>
          )
        })
      ) : (
        <span>Empty</span>
      )}
    </div>
  )
}
function Comparison({ a }: { a: Sort }) {
  if (a.method === 'merge') return null
  const alt: Sort = { ...a, method: a.method === 'selection' ? 'bubble' : 'selection' }
  const other = pass(alt, sortExample(alt))
  return (
    <div className="sort-summary">
      <span>{alt.method === 'bubble' ? 'Bubble' : 'Selection'} on the same row</span>{' '}
      <code>{other.row.join(' ')}</code>{' '}
      <small>
        {other.swaps} {other.swaps === 1 ? 'swap' : 'swaps'}
      </small>
    </div>
  )
}

export function SortScene({ a, answer, solved, change, checked }: Props) {
  const { row, remaining, pair, mistake, done, turns, swaps, comparisons } = pass(a, answer)
  const log = moves(answer)
  const title =
    a.method === 'bubble' ? 'Bubble pass' : a.method === 'selection' ? 'Selection pass' : 'Merge runs'
  return (
    <Lab
      title={title}
      icon={<ArrowUpDown size={20} aria-hidden />}
      subtitle={`${log.length} of ${turns} moves`}
      theme="coral"
    >
      {a.method === 'merge' ? (
        <>
          <div className="sort-runs">
            {(['left', 'right'] as const).map((side) => (
              <div key={side}>
                <p>{side === 'left' ? 'L · Left' : 'R · Right'}</p>
                <Crates label={`${side} run`} values={remaining[side]} pair={[0]} />
              </div>
            ))}
          </div>
          <div>
            <p className="sort-description">Output so far</p>
            <Crates
              values={row}
              label={`Output ${log.map((m, i) => m[0] + row[i]).join(' ')}`}
              origins={log.map((m) => m[0].toUpperCase())}
            />
          </div>
        </>
      ) : (
        <>
          <p className="sort-description">
            Starting row <code>{a.values.join(' ')}</code>
          </p>
          <Crates values={row} pair={pair} label="Current row" />
        </>
      )}
      <div className="sort-info" aria-live="polite">
        <p>
          {done
            ? a.method === 'merge'
              ? 'Both lines are empty. Check your merge.'
              : 'Pass complete. Compare with the starting row.'
            : a.method === 'merge'
              ? 'Take the next front item.'
              : a.method === 'bubble'
                ? `Compare ${row[pair[0]]} and ${row[pair[1]]}.`
                : `Minimum ${row[pair[0]]} · candidate ${row[pair[1]]}`}
        </p>
        <small>
          {comparisons} {comparisons === 1 ? 'comparison' : 'comparisons'}
          {a.method !== 'merge' && ` · ${swaps}${swaps === 1 ? ' swap' : ' swaps'}`}
        </small>
      </div>
      <div className="probe-tools">
        <button
          type="button"
          disabled={!log.length || solved}
          onClick={() => change(log.slice(0, -1).join(' '))}
        >
          <Undo2 size={15} aria-hidden /> Undo move
        </button>
        {checked && mistake && (
          <button type="button" onClick={() => change(log.slice(0, mistake.index).join(' '))}>
            Rewind to move {mistake.index + 1}
          </button>
        )}
      </div>
      {solved && <Comparison a={a} />}
    </Lab>
  )
}
export function SortInput({ a, answer, solved, change }: Props) {
  const { done, remaining } = pass(a, answer)
  const choices: Move[] =
    a.method === 'merge'
      ? ['left', 'right']
      : a.method === 'bubble'
        ? ['swap', 'keep']
        : ['take', 'keep']
  return (
    <fieldset className="lab-pick">
      <legend>{done ? 'All moves made' : 'Next move'}</legend>
      <div className="lab-buttons">
        {choices.map((m) => (
          <button
            key={m}
            type="button"
            disabled={done || solved || ((m === 'left' || m === 'right') && !remaining[m].length)}
            onClick={() => change([...moves(answer), m].join(' '))}
          >
            {moveNames[m]}
          </button>
        ))}
      </div>
    </fieldset>
  )
}
