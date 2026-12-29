import { useCallback, useState } from 'react'
import { MousePointerClick, RotateCcw } from 'lucide-react'
import { type Listener, type Gesture, eventsRun, listenChoices, listenerCode } from '../engine/listener'
import { Lab, TextEntry } from './Lab'
import { PageFrame } from './PageFrame'
import type { PuzzleProps } from './Puzzle'
import { Settings } from './Settings'
import { Listing } from './Workbench'

type Props = PuzzleProps & { a: Listener }
function LiveCounter({ a, plan }: { a: Listener; plan: string }) {
  const [events, record] = useState('')
  const [reset, start] = useState(0)
  const frames = eventsRun(a, plan, events)
  const full = events.length >= 12
  const send = useCallback((event: Gesture) => record((s) => (s.length >= 12 ? s : s + event)), [])
  // Text fields commit a native change on blur. React's onChange also fires
  // per keystroke, so listen to the native change event explicitly.
  const listen = useCallback(
    (el: HTMLInputElement | null) => {
      if (!el) return
      const commit = () => send('C')
      el.addEventListener('change', commit)
      return () => el.removeEventListener('change', commit)
    },
    [send],
  )
  return (
    <>
      <PageFrame caption="events.html">
        <style>
          {
            'body{display:grid;gap:12px} div{display:flex;align-items:center;justify-content:space-between;gap:12px} output{font-size:2rem;font-weight:800;color:#403291} label{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:12px}'
          }
        </style>
        <div>
          <button type="button" id="bell" disabled={full} onClick={() => send('B')}>
            Bell
          </button>
          <output aria-label="Display">{frames.at(-1)?.value}</output>
        </div>
        <label>
          Note
          <input
            ref={listen}
            id="note"
            key={reset}
            maxLength={32}
            type="text"
            autoComplete="off"
            disabled={full}
            placeholder="Try typing…"
            onInput={() => send('T')}
            onClick={() => send('F')}
          />
        </label>
      </PageFrame>
      <div className="event-log">
        <div className="strip-hint">
          <span>{full ? 'Trial ended' : 'Recent events'}</span>
          <button
            className="again"
            type="button"
            onClick={() => {
              record('')
              start((r) => r + 1)
            }}
          >
            <RotateCcw size={15} aria-hidden /> Restart
          </button>
        </div>
        <div aria-live="polite">
          {frames.slice(-3).map(({ order: i, label, detail, value, calls }) => (
            <div className="one-event" key={`${label}-${i}`}>
              <code>{detail}</code>
              <span>{calls.join(', ') || 'No call'}</span>
              <b>{value}</b>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
export function ListenerScene({ a, answer, checked, solved, help }: Props) {
  const plan = a.mode === 'wire' ? answer : a.starter
  const reveal = a.mode === 'wire' || checked || solved || help > 1
  return (
    <Lab
      title="Event lab"
      subtitle="JS simulation"
      icon={<MousePointerClick aria-hidden size={20} />}
      theme="iris"
    >
      {reveal && <LiveCounter key={plan} a={a} plan={plan} />}
      <Listing code={listenerCode(a, plan)} />
      <p className="page-action">
        #bell is a button. #note is a text field. The number appears in an output element.{' '}
        {reveal
          ? 'Try up to 12 events. Trial text stays out of your save. Changing the code restarts the page.'
          : 'Predict first, then check to try the page.'}
      </p>
    </Lab>
  )
}
export function ListenerInput(props: Props) {
  const { a, checked, solved, help } = props
  const show = a.mode === 'wire' || checked || solved || help > 1
  const frames = eventsRun(a, a.mode === 'wire' ? a.sample : a.starter)
  return (
    <>
      {a.mode === 'wire' && <Settings {...props} choices={listenChoices} fields={a.fields} />}
      <div className="color-report">
        <b>{a.mode === 'wire' ? 'Goal for a fresh page' : 'One run in order'}</b>
        {frames.map(({ order: i, label, detail, value, calls }) => (
          <div key={`${label}-${i}`}>
            <span>
              {i}. {label}
              {i > 0 && (a.mode === 'predict' || checked || solved || help >= 2) && ` · ${detail}`}
            </span>
            {show && <b>{a.mode === 'predict' && calls.length > 1 ? calls.join(', ') : value}</b>}
          </div>
        ))}
      </div>
      {a.mode === 'predict' ? (
        <TextEntry
          {...props}
          label="Displays from load to last event"
          placeholder="Numbers in order"
          info="One number per line above. Separate with spaces."
        />
      ) : (
        <p className="listener-tip">Test wiring replays this sequence from the beginning.</p>
      )}
    </>
  )
}
