import { useState } from 'react'
import { ArchiveRestore } from 'lucide-react'
import {
  type Trade,
  type Argument,
  type Brief,
  restart,
  comparePlans,
  targets,
  plans,
  planNames,
  measures,
  titles,
  signed,
  encodeArgument,
  decodeArgument,
  writing,
} from '../engine/trade'
import { steps } from '../engine/sequence'
import type { PuzzleProps } from './Puzzle'
import { Lab, Choices, TextEntry } from './Lab'
import { Records } from './Records'
import { Instructions, Timeline } from './Deck'
import './trade.css'

type Props = PuzzleProps & { a: Trade }
function Edits({ data }: { data: number[] }) {
  return (
    <div className="edit-strip">
      {data.map((n, i) => {
        const id = `edit-${i + 1}`
        return <code key={id}>{signed(n)}</code>
      })}
    </div>
  )
}
function Compare({ a, answer, solved }: Props & { a: Brief }) {
  const arg = decodeArgument(answer)
  const { chosen, rival } = comparePlans(a, arg)
  const [removed, setRemoved] = useState(0)
  const at = Math.min(removed, chosen.history.length)
  return (
    <>
      <div className="save-file">
        <b>After reopening · {planNames[arg.plan]}</b>
        <div>{arg.plan === 'log' ? 'Sum all edits from zero' : `Total ${chosen.total}`}</div>
        {chosen.history.length > 0 && <Edits data={chosen.history} />}
      </div>
      <Records
        caption="Compare the same edits"
        columns={['Measure', 'Yours', planNames[a.opponent]]}
        rows={measures.map((k) => [titles[k], chosen.metrics[k], rival.metrics[k]])}
      />
      <div className="design-goals">
        {targets(a).map((s) => (
          <span key={s}>{s}</span>
        ))}
      </div>
      {solved && chosen.history.length > 0 && (
        <label className="undo-control">
          Replay after reopening · {at} undone
          <input
            type="range"
            min="0"
            max={chosen.history.length}
            value={at}
            onChange={(e) => setRemoved(Number(e.target.value))}
          />
          <output>Counter · {chosen.values[at]}</output>
        </label>
      )}
    </>
  )
}
export function TradeScene(props: Props) {
  const { a, answer, checked, solved, help } = props
  const reference = restart(a.edits, 'log', 1)
  const mine = a.mode === 'pair' ? restart(steps(answer).map(Number), 'log', 1) : undefined
  const restore = a.mode === 'recover' ? restart(a.edits, a.plan, a.keep) : undefined
  return (
    <Lab
      title="Save and reopen"
      subtitle="File model"
      icon={<ArchiveRestore size={20} aria-hidden />}
      theme="coral"
    >
      <div>
        <div className="strip-hint">{a.mode === 'recover' ? 'File contents' : 'Edits from zero'}</div>
        {restore && a.mode === 'recover' ? (
          <>
            {a.plan !== 'log' && <b>Saved total · {restore.total}</b>}
            <Edits data={restore.history} />
            <span>{planNames[a.plan]} · oldest to newest</span>
          </>
        ) : (
          <Edits data={a.edits} />
        )}
      </div>
      {a.mode === 'pair' && mine && (
        <>
          <Records
            caption="Two histories"
            columns={['Series', 'Final', 'Undo once']}
            rows={[
              ['Reference', reference.total, reference.values[1]],
              ['Yours', mine.total, mine.values[1] ?? '—'],
            ]}
          />
          <div className="lab-screen">Saved by Total only · {mine.total}</div>
          <p>
            Each edit adds its signed number. Undo reverses the newest edit. Each history starts from
            zero.
          </p>
        </>
      )}
      {a.mode === 'recover' && restore && (checked || solved || help >= 2) && (
        <div className="lab-screen">
          Reopen → undo
          <br />
          {restore.values.slice(0, a.test + 1).join(' → ')}
        </div>
      )}
      {a.mode === 'recover' && (
        <p>
          Each signed edit changed the total once. For an event log, sum the file to reopen. For a saved
          total, the changes are already included.
        </p>
      )}
      {a.mode === 'argue' && <Compare {...props} a={a} />}
    </Lab>
  )
}
function Defence({ a, answer, solved, change, ...props }: Props & { a: Brief }) {
  const d = decodeArgument(answer)
  const patch = (changes: Partial<Argument>) => change(encodeArgument({ ...d, ...changes }))
  return (
    <>
      <Choices
        label="My design"
        options={plans.map((p) => planNames[p])}
        value={planNames[d.plan]}
        disabled={solved}
        onPick={(name) => patch({ plan: plans.find((p) => planNames[p] === name) ?? 'total' })}
      />
      <details className="tag-help">
        <summary>How we count the work</summary>
        <p>
          Total only writes and keeps one running number. It has no undo history. Event log writes one
          signed number for each edit. Reopening sums every number.
        </p>
        <p>
          Total + recent writes the total and the new edit each time. It overwrites the oldest edit when
          full. To reopen, read only the total. Saved edits let you undo later.
        </p>
        <p>
          One number uses one slot. Count writes while editing, reads to reopen and available undos after
          reopening. Ignore file metadata, timing and the work of undo itself.
        </p>
      </details>
      <div className="settings">
        {d.plan === 'recent' && (
          <label className="field">
            Recent edits to keep
            <select
              disabled={solved}
              value={d.keep}
              onChange={(e) => patch({ keep: Number(e.target.value) })}
            >
              {a.edits.map((_, i) => {
                const count = i + 1
                return <option key={count}>{count}</option>
              })}
            </select>
          </label>
        )}
        {(['benefit', 'cost'] as const).map((key) => (
          <label key={key} className="field">
            {key === 'benefit' ? 'Requirement it fixes' : 'Cost I accept'}
            <select value={d[key]} disabled={solved} onChange={(e) => patch({ [key]: e.target.value })}>
              <option value="">Choose a measure</option>
              {measures.map((k) => (
                <option key={k} value={k}>
                  {titles[k]}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <TextEntry
        {...props}
        change={(proof) => patch({ proof })}
        answer={d.proof}
        solved={solved}
        characters={12}
        label="Test result"
        placeholder="Final number"
        info={
          a.test
            ? `Reopen, then undo ${a.test} ${a.test === 1 ? 'edit' : 'edits'}.`
            : 'Give the value at reopening.'
        }
      />
      {solved ? (
        <div className="defence">{writing(a, d)}</div>
      ) : (
        <details className="tag-help" open={d.note ? true : undefined}>
          <summary>Explain it in your own words · optional</summary>
          <label className="field">
            My explanation
            <textarea
              autoComplete="off"
              rows={3}
              maxLength={400}
              spellCheck={false}
              value={d.note ?? ''}
              onChange={(e) => patch({ note: e.target.value })}
            />
          </label>
          <p>
            Saved with your attempt on this device. Only the measurements and test result are checked.
          </p>
        </details>
      )}
    </>
  )
}
export function TradeInput(props: Props) {
  const { a } = props
  if (a.mode === 'pair')
    return (
      <>
        <Instructions {...props} a={a} />
        <Timeline {...props} a={a} />
      </>
    )
  if (a.mode === 'recover')
    return (
      <TextEntry
        {...props}
        label="Total at reopening and after each undo"
        placeholder="Numbers in order"
        info="Use spaces between numbers."
      />
    )
  return <Defence {...props} a={a} />
}
