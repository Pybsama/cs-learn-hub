import { Archive, Undo2 } from 'lucide-react'
import type { PuzzleProps } from './Puzzle'
import { type Buckets, chains, lookup, rebuilt, tableSizes } from '../engine/buckets'
import { Lab } from './Lab'
import './buckets.css'
type Props = PuzzleProps & { a: Buckets }
function activeTable({ a, answer, change }: Props) {
  if (a.mode !== 'resize') return { a, answer, change }
  const { table, path } = rebuilt(a, answer)
  return { a: table, answer: path, change: (value: string) => change(`${table.slots}:${value}`) }
}

export function BucketsScene(props: Props) {
  const { a, answer, change } = activeTable(props)
  const { solved } = props
  const sizes = props.a.mode === 'resize' ? tableSizes(props.a) : []
  const place = a.mode === 'place'
  const rows = chains(a, place ? answer : undefined)
  const { index, current, row, position } = lookup(a, answer)
  const seen = Math.min(position + 1, row.length)
  const key = place ? a.keys[answer.length] : a.target
  const path = answer.replace(/[+-]$/, '')
  return (
    <Lab
      icon={<Archive size={20} aria-hidden />}
      title="Parcel index"
      subtitle={`${a.slots} buckets`}
      theme="coral"
    >
      {props.a.mode === 'resize' && (
        <div className="bucket-resize">
          <p>Keys in order · {a.keys.join(', ')}</p>
          <fieldset>
            <legend>Rebuild the table</legend>
            <div>
              {sizes.map((n) => (
                <button
                  type="button"
                  key={n}
                  disabled={solved}
                  aria-pressed={a.slots === n}
                  onClick={() => {
                    if (n !== a.slots) props.change(`${n}:`)
                  }}
                >
                  {n} buckets
                </button>
              ))}
            </div>
          </fieldset>
          <p aria-live="polite">
            Longest chain · {Math.max(...rows.map((r) => r.length))} of {props.a.limit} allowed
          </p>
        </div>
      )}
      <div className="bucket-rule">
        {key === undefined
          ? 'All keys placed'
          : `${(place ? 'Place ' : 'Find ') + key} · bucket = ${key} % ${a.slots}`}
      </div>
      <div className="bucket-table">
        {rows.map((r, i) => {
          const label = `Bucket ${i}`
          const active = place ? Number(answer.at(-1)) === i : index === i
          return (
            <button
              type="button"
              key={label}
              className="bucket-row"
              data-active={active}
              disabled={solved || (place && answer.length === a.keys.length)}
              onClick={() => change((place ? answer : '') + i)}
            >
              <b>
                <i className="sr-only">Bucket </i>
                {i}
              </b>
              <span id={`bucket-data-${i}`}>
                {place
                  ? r.join(' → ') || 'Empty'
                  : index !== i
                    ? sizes.length
                      ? `${r.length} ${r.length === 1 ? 'key' : 'keys'} · Open`
                      : 'Open chain'
                    : row.slice(0, position + 1).join(' → ') +
                      (current === undefined ? (row.length ? ' → end' : 'end') : ' → …')}
              </span>
            </button>
          )
        })}
      </div>
      <p className="bucket-state" aria-live="polite">
        {place
          ? `Incoming · ${a.keys.slice(answer.length).join(', ') || 'none'}`
          : !answer
            ? 'Open a bucket to check its first link.'
            : current === undefined
              ? 'Empty link · end of chain'
              : `Current key ${current} · wanted ${a.target}`}
      </p>
      <div className="probe-tools">
        <span>
          {place
            ? `${answer.length} placed`
            : !answer
              ? 'No probes'
              : `${seen} ${seen === 1 ? 'key' : 'keys'} seen`}
        </span>
        <button type="button" disabled={!answer || solved} onClick={() => change(path.slice(0, -1))}>
          <Undo2 size={16} aria-hidden />
          Undo {place ? 'placement' : 'probe'}
        </button>
      </div>
    </Lab>
  )
}
export function BucketsInput(props: Props) {
  const { a, answer, change } = activeTable(props)
  const { solved } = props
  if (a.mode === 'place')
    return (
      <div className="lab-result">
        <span>Bucket order</span>
        <code>{[...answer].join(' · ') || '—'}</code>
      </div>
    )
  const { current } = lookup(a, answer)
  const path = answer.replace(/[+-]$/, '')
  return (
    <fieldset className="lab-pick">
      <legend>Look up {a.target}</legend>
      <div className="lab-buttons">
        <button
          type="button"
          disabled={solved || current === undefined}
          onClick={() => change(`${path}>`)}
        >
          Next link
        </button>
        <button
          type="button"
          disabled={solved || !answer}
          aria-pressed={answer.endsWith('+')}
          onClick={() => change(`${path}+`)}
        >
          Found
        </button>
        <button
          type="button"
          disabled={solved || !answer}
          aria-pressed={answer.endsWith('-')}
          onClick={() => change(`${path}-`)}
        >
          Absent
        </button>
      </div>
    </fieldset>
  )
}
