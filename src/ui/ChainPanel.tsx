import { Link2, Undo2 } from 'lucide-react'
import { useState } from 'react'
import { type Chain, walkLinks, edges } from '../engine/chain'
import { Lab } from './Lab'
import type { PuzzleProps } from './Puzzle'
import './chain.css'
type Props = PuzzleProps & { a: Chain }
export function ChainScene({ a, answer, change, solved }: Props) {
  const { links, order, issue, cycle, outside } = walkLinks(a, answer)
  const visits = edges(answer)
  const trace = a.mode === 'trace'
  const shown = trace ? visits : order
  const last = visits.at(-1)
  return (
    <Lab
      title="Link map"
      subtitle="Symbolic addresses"
      theme="iris"
      icon={<Link2 size={20} aria-hidden />}
    >
      <div className="chain-pointer">
        head <b>→ {links.get('head')}</b>
      </div>
      <div className="chain-list">
        {[...a.slots].map((id, i) => {
          const next = links.get(id)
          const offRoute = outside.includes(id)
          const label = `Slot ${i}, node ${id}, next ${next}${offRoute ? ', off the route' : ''}`
          const inner = (
            <>
              <small>Slot {i}</small>
              <b>
                <i className="sr-only">Node </i>
                {id}
              </b>
              <span>
                <i className="sr-only">Next </i>
                <i aria-hidden>→ </i>
                {next}
              </span>
            </>
          )
          return trace ? (
            <button
              type="button"
              key={id}
              data-hot={id === last}
              disabled={solved || visits.length >= a.limit}
              onClick={() => change([...visits, id].join(' '))}
            >
              {inner}
            </button>
          ) : (
            <div
              key={id}
              aria-label={label}
              role="img"
              data-outside={offRoute}
              data-hot={last?.split(':')[0] === id}
            >
              {inner}
            </div>
          )
        })}
      </div>
      <div className="chain-route lab-screen" aria-live="polite">
        {trace ? 'Visits' : 'From head'} · {shown.join(' → ') || '—'}
        {!trace && (cycle ? ` → ${cycle} ↺` : ' → end')}
        {!trace && (
          <span className="chain-outside">
            {outside.length ? `Off the route · ${outside.join(', ')}` : 'Every card is on the route.'}
          </span>
        )}
      </div>
      <p className="chain-status" aria-live="polite">
        {issue ||
          (trace
            ? 'Choose the next card in the route.'
            : last
              ? `Just set ${last.replace(':', ' → ')}.`
              : 'Change one link at a time. Undo to try another order.')}
      </p>
      <div className="probe-tools">
        <span>
          {visits.length} / {a.limit} {trace ? 'visits' : 'changes'}
        </span>
        <button
          type="button"
          disabled={solved || !visits.length}
          onClick={() => change(visits.slice(0, -1).join(' '))}
        >
          <Undo2 size={16} aria-hidden /> Undo {trace ? 'visit' : 'link'}
        </button>
      </div>
    </Lab>
  )
}
export function ChainInput({ a, answer, change, solved }: Props) {
  const [from, choose] = useState('head')
  if (a.mode === 'trace')
    return (
      <div className="lab-result">
        <span>Your route</span>
        <code>{answer.replaceAll(' ', ' → ') || '—'}</code>
      </div>
    )
  const { issue } = walkLinks(a, answer)
  const full = edges(answer).length >= a.limit
  return (
    <div className="chain-editor">
      <label>
        Link to edit
        <select
          value={from}
          disabled={solved || !!issue || full}
          onChange={(e) => choose(e.target.value)}
        >
          {['head', ...a.slots].map((id) => (
            <option key={id} value={id}>
              {id === 'head' ? id : `${id}.next`}
            </option>
          ))}
        </select>
      </label>
      <fieldset className="lab-pick">
        <legend>
          {issue ? 'Undo the broken link to retry' : full ? 'At the change limit' : 'Point it to'}
        </legend>
        <div className="lab-buttons">
          {[...a.slots, 'end'].map((to) => (
            <button
              key={to}
              type="button"
              aria-label={`Point to ${to}`}
              disabled={solved || !!issue || full}
              onClick={() => change([...edges(answer), `${from}:${to}`].join(' '))}
            >
              {to}
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  )
}
