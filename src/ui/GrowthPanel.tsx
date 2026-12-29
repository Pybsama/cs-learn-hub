import { useState } from 'react'
import { ChartNoAxesColumn, Undo2 } from 'lucide-react'
import { type Growth, counts, measure } from '../engine/growth'
import { Lab, TextEntry } from './Lab'
import type { PuzzleProps } from './Puzzle'
import './growth.css'
type Props = PuzzleProps & { a: Growth }

function Bars({ items }: { items: [string, number][] }) {
  const max = Math.max(1, ...items.map(([, v]) => v))
  return (
    <div className="bars" aria-live="polite">
      {items.map(([label, value]) => (
        <div key={label}>
          <p>
            {label}
            <b>{value}</b>
          </p>
          <div>
            <i style={{ width: `${(value / max) * 100}%` }} />
          </div>
        </div>
      ))}
    </div>
  )
}
function Range({
  title,
  value,
  max,
  change,
  locked,
}: {
  title: string
  value: number
  max: number
  change: (n: number) => void
  locked: boolean
}) {
  return (
    <label className="cost-range">
      <span>
        {title} <b>{value}</b>
      </span>
      <input
        type="range"
        aria-label={title}
        min={1}
        max={max}
        value={value}
        disabled={locked}
        onChange={(e) => change(e.target.valueAsNumber)}
      />
    </label>
  )
}
export function GrowthScene({ a, answer, change, solved, task }: Props) {
  const [trial, switchTo] = useState(1)
  if (a.mode === 'arrange') {
    const values = [...answer].map(Number)
    const stats = measure(values, a.target)
    return (
      <Lab
        icon={<ChartNoAxesColumn size={20} aria-hidden />}
        title="Count the work"
        subtitle="Actual moves"
      >
        <div className="arranged">
          {a.values.map((id, i) => (
            <b key={id}>{answer[i] ?? '·'}</b>
          ))}
        </div>
        <p className="cost-caption">
          {answer
            ? `On the ${answer.length}${answer.length === 1 ? ' tile' : ' tiles'} placed so far`
            : 'Place tiles to run the algorithms'}
        </p>
        <Bars
          items={[
            [
              a.goal === 'scan' ? `Scan for ${a.target}` : 'Bubble comparisons',
              a.goal === 'scan' ? stats.scan : stats.bubble,
            ],
            ['Bubble swaps', stats.swaps],
            ['Selection comparisons', stats.selection],
          ]}
        />
        <div className="probe-tools">
          <span>
            {values.length} of {a.values.length} placed
          </span>
          <button type="button" disabled={solved || !answer} onClick={() => change(answer.slice(0, -1))}>
            <Undo2 size={15} aria-hidden />
            Undo tile
          </button>
        </div>
      </Lab>
    )
  }
  if (a.mode === 'limit') {
    const n = Number(answer)
    const { scan, binary, selection, merge } = counts(n)
    return (
      <Lab
        icon={<ChartNoAxesColumn size={20} aria-hidden />}
        title="Comparison lab"
        subtitle="Worst case"
      >
        <Range title="Row length" value={n} change={(v) => change(String(v))} max={64} locked={solved} />
        <Bars
          items={
            a.metric === 'binary'
              ? [
                  ['Linear search', scan],
                  ['Binary search', binary],
                ]
              : [
                  ['Selection sort', selection],
                  ['Merge sort', merge],
                ]
          }
        />
        <p className="cost-caption">
          {a.metric === 'binary'
            ? 'Count one comparison per probe. Both searches start with a sorted row.'
            : 'Count only key comparisons. A merge takes from the front of two sorted runs.'}
        </p>
      </Lab>
    )
  }
  const largest = a.mode === 'batches' ? Math.max(a.queries, a.after) : a.queries
  const max = task.role === 'guide' || solved ? largest : largest - 1
  const q = solved && a.mode !== 'batches' ? a.queries : trial
  const { scan, binary, merge, prepared } = counts(a.n, q)
  return (
    <Lab
      icon={<ChartNoAxesColumn size={20} aria-hidden />}
      title={`${a.n} records`}
      subtitle="Worst case"
    >
      <dl className="cost-list">
        <div>
          <dt>One scan</dt>
          <dd>{a.n}</dd>
        </div>
        <div>
          <dt>Sort once</dt>
          <dd>{merge}</dd>
        </div>
        <div>
          <dt>One binary search</dt>
          <dd>{binary}</dd>
        </div>
      </dl>
      <Range
        title="Trial searches"
        max={max}
        value={q}
        change={switchTo}
        locked={solved && a.mode !== 'batches'}
      />
      <Bars
        items={[
          ['Repeated scans', scan],
          ['Sort once + binary searches', prepared],
        ]}
      />
      <p className="cost-caption">
        {a.mode === 'batches'
          ? solved
            ? 'Move the slider to compare both batches. Each starts with new, unsorted records.'
            : `Try smaller batches here. Predict the cost for ${largest} searches yourself.`
          : max < a.queries
            ? `Try smaller workloads. Predict the cost for ${a.queries} searches yourself.`
            : 'Compare the total number of key comparisons.'}
      </p>
    </Lab>
  )
}
export function GrowthInput(props: Props) {
  const { a, answer, change, solved } = props
  if (a.mode === 'arrange')
    return (
      <fieldset className="lab-pick">
        <legend>Choose the next tile</legend>
        <div className="lab-buttons tiles">
          {a.values.map((n) => (
            <button
              type="button"
              key={n}
              aria-label={`Place ${n}`}
              disabled={solved || answer.includes(String(n))}
              onClick={() => change(answer + n)}
            >
              {n}
            </button>
          ))}
        </div>
      </fieldset>
    )
  if (a.mode === 'limit')
    return (
      <div className="lab-result">
        <span>Your largest size</span>
        <code>{answer}</code>
      </div>
    )
  const batches = a.mode === 'batches'
  const rows = batches
    ? [`First batch · ${a.queries} searches`, `Second batch · ${a.after} searches`]
    : [`Plan for ${a.queries} searches`]
  const fields = answer ? answer.split(' ') : [...rows.map(() => 'choose'), '']
  function update(index: number, value: string) {
    change(fields.map((field, i) => (index === i ? value : field)).join(' '))
  }
  return (
    <>
      {rows.map((label, i) => (
        <fieldset key={label} className="lab-pick">
          <legend>{label}</legend>
          <div className="lab-buttons">
            {['scan', 'prepare'].map((p) => (
              <button
                type="button"
                key={p}
                aria-pressed={fields[i] === p}
                disabled={solved}
                onClick={() => update(i, p)}
              >
                {p === 'scan' ? 'Scan' : 'Sort once'}
              </button>
            ))}
          </div>
        </fieldset>
      ))}
      <TextEntry
        label={batches ? 'Total comparisons saved' : 'Comparisons saved'}
        placeholder={batches ? 'Compared with all scans' : 'Enter the difference'}
        answer={fields[rows.length]}
        solved={solved}
        characters={6}
        change={(v) => update(rows.length, v.replace(/\D/g, ''))}
      />
    </>
  )
}
