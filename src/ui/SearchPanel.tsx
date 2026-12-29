import { Search as Glass, Undo2 } from 'lucide-react'
import { type Search, probes, probeList, searchExample } from '../engine/search'
import type { PuzzleProps } from './Puzzle'
import { Lab } from './Lab'
import './search.css'
type Props = PuzzleProps & { a: Search }

export function SearchScene({ a, answer, change, solved, task, help, checked }: Props) {
  const { possible, opened, found, hit, note } = probes(a, answer)
  const visible = task.role === 'guide' || task.role === 'explore' || solved || checked || help >= 2
  const count = opened.length
  const range = found
    ? ''
    : possible.length
      ? hit !== undefined
        ? `Possible earlier matches at ${possible.join(', ')}.`
        : `Only ${possible.join(', ')} remain possible.`
      : 'No possible positions remain.'
  const limited = a.budget < a.values.length
  return (
    <Lab
      icon={<Glass size={20} aria-hidden />}
      title={a.occurrence === 'first' ? `Find the first ${a.target}` : `Find ${a.target}`}
      subtitle={a.order === 'mixed' ? 'Mixed order' : 'Ascending order'}
      theme="iris"
    >
      <div
        className="locker-row"
        style={{ gridTemplateColumns: `repeat(${a.values.length},minmax(0,1fr))` }}
      >
        {a.values.map((value, i) => {
          const seen = opened.includes(i)
          const out = visible && !seen && !possible.includes(i) && !found
          const position = `locker ${i}`
          return (
            <button
              type="button"
              className="locker"
              key={position}
              data-seen={seen}
              data-out={out}
              data-hit={seen && value === a.target}
              disabled={solved || seen || found}
              aria-label={seen ? undefined : (out ? 'Ruled out locker ' : 'Open locker ') + i}
              onClick={() => change([...opened, i].join(' '))}
            >
              <span>
                {seen ? (
                  <>
                    <i className="sr-only">Value </i>
                    {value}
                  </>
                ) : out ? (
                  '×'
                ) : (
                  '?'
                )}
              </span>
              <b>
                {seen && <i className="sr-only">in locker </i>}
                {i}
              </b>
            </button>
          )
        })}
      </div>
      <div className="probe-tools">
        <span>
          {count} {count === 1 ? 'probe' : 'probes'}
          {limited ? ` · limit ${a.budget}` : ''}
        </span>
        <button
          type="button"
          disabled={solved || count === 0}
          onClick={() => change(opened.slice(0, -1).join(' '))}
        >
          <Undo2 size={16} aria-hidden />
          Undo probe
        </button>
      </div>
      <div className="search-ticker" aria-live="polite">
        {count > 0 && <code>Route {opened.join(' → ')}</code>}
        <p>
          {visible || !count ? note : `Locker ${opened.at(-1)} holds ${a.values[opened[count - 1]]}.`}
        </p>
        {visible && count > 0 && range && <p>{range}</p>}
        {limited && count > a.budget && <p>Over the limit. Try another route.</p>}
      </div>
      {solved && a.order === 'sorted' && (
        <div className="search-compare">
          <span>Same row</span>
          <b>Scan {probeList(searchExample({ ...a, method: 'scan' })).length}</b>
          <b>Halve {probeList(searchExample({ ...a, method: 'middle' })).length}</b>
        </div>
      )}
    </Lab>
  )
}
export function SearchInput({ a, answer, solved, change }: Props) {
  const { opened, verdict } = probes(a, answer)
  return (
    <fieldset className="lab-pick">
      <legend>
        {a.occurrence === 'first' ? 'Have you located the first match?' : 'Your conclusion'}
      </legend>
      <div className="lab-buttons">
        {['Found', 'Absent'].map((word) => (
          <button
            key={word}
            type="button"
            disabled={solved}
            aria-pressed={verdict === word.toLowerCase()}
            onClick={() => change([...opened, word.toLowerCase()].join(' '))}
          >
            {word}
          </button>
        ))}
      </div>
    </fieldset>
  )
}
