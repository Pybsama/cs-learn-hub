import { CodeXml, Database, SlidersHorizontal, Undo2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { type Query, queryChoices, runQuery, chosenIds, rowName, readQuery } from '../engine/query'
import { asSQL, maxSQL, sqlText } from '../engine/sqlText'
import type { PuzzleProps } from './Puzzle'
import { Lab } from './Lab'
import { Records } from './Records'
import { Settings } from './Settings'
import { Listing } from './Workbench'

type Props = PuzzleProps & { a: Query }
export function QueryScene({ a, answer, change, checked, help, solved }: Props) {
  const [inspect, select] = useState(0)
  const editing = a.mode === 'edit'
  const reveal = editing || solved || checked || help > 1
  const read = editing ? readQuery(a, answer) : { ok: true as const, plan: a.starter }
  const [, op, bound, order] = read.ok ? read.plan.split(' ') : []
  const result = read.ok ? runQuery(a, read.plan) : undefined
  const chosen = editing ? [] : chosenIds(answer)
  const [id, name, n] = a.rows[inspect]
  function toggle(i: number) {
    const key = a.rows[i][0]
    if (!solved)
      change((chosen.includes(key) ? chosen.filter((k) => k !== key) : [...chosen, key]).join(' '))
  }
  return (
    <Lab title="SQL explorer" subtitle="Simulation" icon={<Database size={20} aria-hidden />}>
      <div>
        <Records
          caption={`${a.table} · ${editing ? 'Inspect any row' : 'Pick rows in result order'}`}
          columns={['id', a.label, a.measure]}
          rows={a.rows}
          pick={editing ? select : toggle}
          through={!editing && solved ? -1 : undefined}
          highlight={editing ? [inspect] : a.rows.flatMap(([id], i) => (chosen.includes(id) ? [i] : []))}
        />
        {editing && result && (
          <div className="query-inspect" aria-live="polite">
            {name} ·{' '}
            {op === '*'
              ? 'No filter. Keep this row.'
              : `${n} ${op} ${bound} is ${result.kept.includes(id)}. ${result.kept.includes(id) ? 'Keep.' : 'Exclude.'}`}
          </div>
        )}
      </div>
      {result && <Listing code={result.code} />}
      {!result ? (
        <p className="sql-note">The table is ready. Finish your query to see which rows it keeps.</p>
      ) : reveal ? (
        <div>
          <Records
            caption={`Result · ${result.records.length} ${result.records.length === 1 ? 'row' : 'rows'}`}
            columns={result.columns}
            rows={result.records}
          />
          {result.tie && (
            <p className="byte-caption">
              {order === 'none'
                ? 'Without ORDER BY, row order can change.'
                : 'Tied values can appear in either order.'}
            </p>
          )}
        </div>
      ) : (
        <p className="sql-note">
          Predict first. Check your rows or use a guided step to see the result.
        </p>
      )}
    </Lab>
  )
}
export function QueryInput(props: Props) {
  const { a, answer, change, solved } = props
  if (a.mode === 'predict') {
    const selected = chosenIds(answer)
    return (
      <div className="sql-status">
        <b>Your result, in order</b>
        <code aria-live="polite">
          {selected.map((id) => rowName(a, id)).join(' → ') || 'Choose a row in the table.'}
        </code>
        <button
          className="bare"
          type="button"
          disabled={!selected.length || solved}
          onClick={() => change(selected.slice(0, -1).join(' '))}
        >
          <Undo2 size={16} aria-hidden /> Undo row
        </button>
      </div>
    )
  }
  return <QueryEditor key={props.task.id} {...props} />
}

function QueryEditor(props: Props) {
  const { a, answer, change, solved } = props
  const source = sqlText(answer)
  const writing = source !== undefined
  const read = readQuery(a, answer)
  const result = read.ok ? runQuery(a, read.plan) : undefined
  const [previous, remember] = useState<{ plan: string; draft: string; incomplete: boolean }>()
  const [overflow, warn] = useState(false)
  const input = useRef<HTMLTextAreaElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  function enter(draft: string) {
    change(draft)
    requestAnimationFrame(() => input.current?.focus())
  }
  function switchView() {
    warn(false)
    if (writing) {
      const plan = read.ok ? read.plan : a.starter
      remember({ draft: answer, plan, incomplete: !read.ok })
      change(plan)
      requestAnimationFrame(() => toggle.current?.focus())
    } else if (result) {
      enter(
        previous && previous.plan === answer && !previous.incomplete
          ? previous.draft
          : asSQL(result.code),
      )
    }
  }
  return (
    <>
      {!solved && (
        <div className="query-mode">
          <button ref={toggle} type="button" className="bare" onClick={switchView}>
            {writing ? (
              <>
                <SlidersHorizontal size={16} aria-hidden />
                {read.ok ? 'Use menus' : 'Use starter menus'}
              </>
            ) : (
              <>
                <CodeXml size={17} aria-hidden />
                Write SQL
              </>
            )}
          </button>
          {!writing && previous?.incomplete && previous.plan === answer && (
            <button type="button" className="bare" onClick={() => enter(previous.draft)}>
              <Undo2 size={16} aria-hidden />
              Restore SQL draft
            </button>
          )}
        </div>
      )}
      {writing ? (
        <div className="sql-writing">
          <label htmlFor="query-draft">Your SQL</label>
          <textarea
            id="query-draft"
            ref={input}
            value={source}
            onChange={(e) => {
              const next = e.target.value
              warn(next.length > maxSQL)
              if (next.length <= maxSQL) change(asSQL(next))
            }}
            disabled={solved}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            rows={5}
            aria-invalid={!read.ok}
            aria-describedby="query-guide"
          />
          {overflow && (
            <p role="alert">
              That edit would go over {maxSQL} characters. Your previous query is still here.
            </p>
          )}
          <div id="query-guide">
            {!read.ok ? (
              <p className="query-problem">{read.error}</p>
            ) : (
              <p>Inspect a row or change a clause to see what it does.</p>
            )}
          </div>
          <details>
            <summary>What can I type?</summary>
            <p>
              Write one SELECT for <code>{a.table}</code>. This simulation uses the same choices as the
              menus. Up to {maxSQL} characters.
            </p>
            <ul>
              <li>
                <code>SELECT</code> all columns with <code>*</code>, just <code>{a.label}</code>, or{' '}
                <code>
                  {a.label}, {a.measure}
                </code>
                .
              </li>
              <li>
                <code>FROM {a.table}</code> names the table.
              </li>
              <li>
                <code>WHERE</code> can compare <code>{a.measure}</code> to a whole number from 0 to 10
                with <code>{'= < <= > >='}</code>.
              </li>
              <li>
                <code>ORDER BY</code> sorts on <code>{a.label}</code> or <code>{a.measure}</code>. Use{' '}
                <code>ASC</code> for smallest first (the default), <code>DESC</code> for largest. To
                break ties after <code>{a.measure}</code>, add a comma and <code>{a.label}</code>. You
                can also sort by <code>id ASC</code>.
              </li>
            </ul>
            <p>Use spaces or line breaks. A final semicolon is optional.</p>
          </details>
        </div>
      ) : (
        <Settings
          {...props}
          choices={queryChoices(a)}
          fields={a.fields}
          disabled={answer.split(' ')[1] === '*' ? [2] : []}
        />
      )}
      {result && (
        <div className="sql-status" aria-live="polite">
          <b>Query result</b>
          <code>{result.records.map((row) => row.join(' ')).join(' · ') || 'No rows'}</code>
        </div>
      )}
    </>
  )
}
