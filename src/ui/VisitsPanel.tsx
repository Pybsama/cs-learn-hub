import { useState } from 'react'
import { PanelsTopLeft } from 'lucide-react'
import {
  type Visits,
  browsers,
  visitTrace,
  visitOptions,
  compareVisits,
  labels,
  type Stop,
} from '../engine/visits'
import { Lab, TextEntry } from './Lab'
import { Records } from './Records'
import type { PuzzleProps } from './Puzzle'
import { Instructions, Timeline } from './Deck'
import { Settings } from './Settings'
import './server.css'

type Props = PuzzleProps & { a: Visits }
function request(a: Visits, [owner, i, value, newSession]: Stop) {
  return `${browsers[owner]}${newSession ? ' (fresh)' : ''} · ${value ? 'POST' : 'GET'} ${a.fields[i].name}${value ? ` = ${value}` : ''}`
}
export function VisitsScene({ a, answer, checked, solved, help }: Props) {
  const [index, pick] = useState(0)
  const start = `At first · ${a.fields.map((f) => `${f.name} = ${f.initial}`).join(' · ')}.`
  const head = {
    title: 'Two browsers',
    subtitle: 'Flask simulation',
    icon: <PanelsTopLeft size={20} aria-hidden />,
  }
  if (a.mode === 'probe') {
    const comparison = compareVisits(a, answer)
    return (
      <Lab {...head} theme="coral">
        <div className="visit-clients">
          {browsers.map((name) => (
            <div key={name}>
              <b>{name}</b>
              <span>Own session</span>
            </div>
          ))}
        </div>
        <p>{start} Try the same requests on both servers.</p>
        <Records
          caption="Replies in order"
          columns={['Request', ...a.compare.map((s) => labels[s])]}
          rows={comparison.map((r) => [
            `${r.name} · ${r.write ? `Set ${r.write}` : 'Read'}`,
            r.reply,
            r.other,
          ])}
          highlight={comparison.flatMap((r, i) => (r.reply === r.other ? [] : [i]))}
        />
        <div className="visit-outcome" aria-live="polite">
          {comparison.length
            ? comparison.some((r) => r.reply !== r.other)
              ? 'Different replies. Which value survived?'
              : 'Same replies so far.'
            : 'Build a short visit history below.'}
        </div>
      </Lab>
    )
  }
  const show = a.mode === 'place' || solved || checked || help >= 2
  const frames = visitTrace(a.fields, a.trips, a.mode === 'place' ? answer : a.plan)
  const frame = frames[index]
  return (
    <Lab {...head} theme="iris">
      <div>
        {start}

        {a.mode === 'predict' &&
          a.fields.map((f, i) => (
            <div key={f.name}>
              {f.name} · {labels[a.plan.split(' ')[i] as keyof typeof labels]}{' '}
            </div>
          ))}
      </div>
      <Records
        caption={show ? 'Inspect a numbered request' : 'Requests in order'}
        columns={['Visit', 'Reply']}
        rows={a.trips.map((trip, i) => [request(a, trip), show || trip[2] ? frames[i].reply : '?'])}
        highlight={show ? [index] : []}
        pick={show ? pick : undefined}
        indexLabel="Request"
        indexHeader="No."
      />
      {show ? (
        <div className="visit-next" aria-live="polite">
          <b>Next GET after request {frame.number}</b>
          <div className="visit-clients">
            {browsers.map((owner, k) => (
              <div key={owner}>
                <b>
                  {owner} · {frame.next[k][a.trips[index][1]]}
                </b>
                <span>{frame.field}</span>
              </div>
            ))}
          </div>
          <span>
            {labels[frame.store]} · {frame.fresh ? 'This browser starts a new session. ' : ''}
            {frame.store === 'local'
              ? 'A local value disappears when the function returns.'
              : frame.store === 'session'
                ? 'Only this browser carries its session into a later request.'
                : 'Both browsers read the same database row.'}
          </span>
        </div>
      ) : (
        <p>Predict only the GET replies. Then inspect the timeline.</p>
      )}
    </Lab>
  )
}
export function VisitsInput(props: Props) {
  const { a } = props
  if (a.mode === 'predict')
    return (
      <TextEntry
        {...props}
        label="GET replies in order"
        info="Separate the words with spaces."
        placeholder="First reply, second reply…"
      />
    )
  if (a.mode === 'probe')
    return (
      <>
        <Instructions {...props} a={a} />
        <Timeline {...props} a={a} />
      </>
    )
  const gets = a.trips.flatMap((trip, i) => (trip[2] ? [] : [{ trip, num: i + 1 }]))
  return (
    <>
      <Settings {...props} choices={visitOptions(a)} />
      <div className="color-report">
        <b>Replies to aim for</b>
        {gets.map(({ trip, num }, i) => (
          <div key={num}>
            <span>
              {num}. {request(a, trip)}
            </span>
            <b>{a.expect[i]}</b>
          </div>
        ))}
      </div>
      <p className="listener-tip">
        POST sets a value. GET reads it. The full timeline runs again after each edit.
      </p>
    </>
  )
}
