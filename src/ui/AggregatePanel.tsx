import { useState } from 'react'
import { Group } from 'lucide-react'
import { type Aggregate, aggregateChoices, countChoices, runAggregate } from '../engine/aggregate'
import { childTag, parentName } from '../engine/join'
import { Settings } from './Settings'
import { RelatedTables } from './JoinPanel'
import { Lab, TryCase } from './Lab'
import { Listing } from './Workbench'
import { Records } from './Records'
import type { PuzzleProps } from './Puzzle'
type Props = PuzzleProps & { a: Aggregate }

export function AggregateScene({ a, answer, checked, solved, help }: Props) {
  const [view, select] = useState(0)
  const edit = a.mode === 'edit'
  const show = edit || checked || solved || help > 1
  const { code, groups, joined, rows, columns } = runAggregate(a, edit ? answer : a.starter)
  const index = Math.max(0, Math.min(view, groups.length - 1))
  const group = groups[index]
  return (
    <Lab title="SQL groups" subtitle="Simulation" icon={<Group size={20} aria-hidden />} theme="iris">
      <details className="sql-data">
        <summary>Original tables</summary>
        <RelatedTables a={a} />
      </details>
      <Listing code={code} />
      {group && (
        <TryCase index={index} pick={select} labels={groups.map((g) => g.label)} title="Inspect group" />
      )}
      <div className="tally-trace" aria-live="polite">
        <Records
          caption="After joining · selected group"
          columns={['Parent', 'c.id', 'tag', ...(show ? ['Adds'] : [])]}
          rows={joined.map((pair) => {
            const [id, cid] = pair
            const i = group?.pairs.indexOf(pair) ?? -1
            return [
              `${id} ${parentName(a, id)}`,
              cid,
              childTag(a, cid),
              ...(show ? [i < 0 ? '·' : group.contributions[i] ? '+1' : '0'] : []),
            ]
          })}
          highlight={joined.flatMap((pair, i) => (group?.pairs.includes(pair) ? [i] : []))}
        />
        {group && show && (
          <p className="query-inspect">
            {group.label} · {group.n} counted · {group.retained ? 'kept' : 'omitted by HAVING'}
          </p>
        )}
      </div>
      {show ? (
        <Records caption="Result" columns={columns} rows={rows} />
      ) : (
        <p className="sql-note">Predict the counts first. Use a guided step to reveal contributions.</p>
      )}
    </Lab>
  )
}
export function AggregateInput(props: Props) {
  const { a, answer } = props
  if (a.mode === 'predict') return <Settings {...props} choices={countChoices(a)} />
  const { rows } = runAggregate(a, answer)
  return (
    <>
      <Settings {...props} choices={aggregateChoices} fields={a.fields} />
      <div className="sql-status" aria-live="polite">
        <b>Grouped result</b>
        <code>{rows.map((row) => row.join(' ')).join(' · ') || 'No groups'}</code>
      </div>
    </>
  )
}
