import { Combine } from 'lucide-react'
import { useState } from 'react'
import { type Related, type Join, joinChoices, parentName, runJoin } from '../engine/join'
import { Lab } from './Lab'
import { Records } from './Records'
import { Listing } from './Workbench'
import { Settings } from './Settings'
import type { PuzzleProps } from './Puzzle'
import './join.css'

type Props = PuzzleProps & { a: Join }
export function RelatedTables({
  a,
  focus,
  match = [],
}: {
  a: Related
  focus?: number
  match?: number[]
}) {
  return (
    <div className="related-tables">
      <Records
        caption={`${a.parent} · p`}
        columns={['id', 'name']}
        rows={a.left}
        highlight={a.left.flatMap(([key], i) => (key === focus ? [i] : []))}
      />
      <Records
        caption={`${a.child} · c`}
        columns={['id', 'tag', a.link]}
        rows={a.right}
        highlight={a.right.flatMap(([key], i) => (match.includes(key) ? [i] : []))}
      />
    </div>
  )
}
export function JoinScene({ a, answer, solved, checked, help }: Props) {
  const [index, select] = useState(0)
  if (a.mode === 'pairs') {
    const choices = answer.split(' ')
    return (
      <Lab title="Connect records" subtitle="Foreign keys" icon={<Combine size={20} aria-hidden />}>
        <RelatedTables a={a} />
        <div className="link-trail" aria-live="polite">
          {a.right.map(([id, tag], i) => (
            <code key={id}>
              {tag} → {choices[i] === '?' ? '?' : parentName(a, Number(choices[i]))}
            </code>
          ))}
        </div>
      </Lab>
    )
  }
  const edit = a.mode === 'build'
  const reveal = edit || checked || solved || help > 1
  const { code, pairs, rows } = runJoin(a, edit ? answer : a.starter)
  const focus = edit ? a.left[index][0] : a.focus
  const result = pairs.flatMap(([p], i) => (p === focus ? [i] : []))
  const matches = pairs.flatMap(([p, c]) => (p === focus && c !== null ? [c] : []))
  return (
    <Lab title="SQL join" subtitle="Simulation" icon={<Combine size={20} aria-hidden />}>
      {edit && (
        <label className="trace-choose">
          Follow a parent
          <select value={index} onChange={(e) => select(Number(e.target.value))}>
            {a.left.map(([id, name], i) => (
              <option value={i} key={id}>
                {name} · {id}
              </option>
            ))}
          </select>
        </label>
      )}
      <RelatedTables a={a} focus={focus} match={reveal ? matches : []} />
      <Listing code={code} />
      {reveal ? (
        <div>
          <Records caption="Result" columns={['name', 'tag']} rows={rows} highlight={result} />
          <p className="query-inspect" aria-live="polite">
            {parentName(a, focus)} · {matches.length} {matches.length === 1 ? 'match' : 'matches'} ·{' '}
            {result.length} result {result.length === 1 ? 'row' : 'rows'}
          </p>
        </div>
      ) : (
        <p className="sql-note">
          Follow the highlighted parent. Check your prediction to reveal the result.
        </p>
      )}
    </Lab>
  )
}
export function JoinInput(props: Props) {
  const { a, answer, change, solved } = props
  if (a.mode === 'pairs') {
    const choices = a.right.map(([id, tag]) => ({
      label: `${tag} · id ${id}`,
      codes: ['?', ...a.left.map(([id]) => String(id)), '-'],
      options: ['Choose a match', ...a.left.map(([id, name]) => `${name} · ${id}`), 'No link'],
    }))
    return <Settings {...props} choices={choices} />
  }
  if (a.mode === 'build') {
    const { rows } = runJoin(a, answer)
    return (
      <>
        <Settings
          {...props}
          choices={joinChoices(a)}
          fields={a.fields ?? (a.filter ? [0, 1, 2] : [0, 1])}
        />
        <div className="sql-status" aria-live="polite">
          <b>Joined rows</b>
          <code>{rows.map(([k, v]) => `${k} / ${v ?? 'NULL'}`).join(' · ') || 'No rows'}</code>
        </div>
      </>
    )
  }
  const keys = answer ? answer.split(' ') : []
  return (
    <fieldset className="lab-pick" disabled={solved}>
      <legend>Rows for {parentName(a, a.focus)}</legend>
      <div className="lab-buttons">
        {a.right.map(([id, tag]) => {
          const key = String(id)
          const chosen = keys.includes(key)
          return (
            <button
              key={key}
              type="button"
              aria-pressed={chosen}
              onClick={() =>
                change(
                  (chosen
                    ? keys.filter((k) => k !== key)
                    : [...keys.filter((k) => !['0', '-'].includes(k)), key]
                  ).join(' '),
                )
              }
            >
              {tag} · id {id}
            </button>
          )
        })}
        <button
          type="button"
          aria-pressed={answer === '0'}
          onClick={() => change(answer === '0' ? '' : '0')}
        >
          One NULL row
        </button>
        <button
          type="button"
          aria-pressed={answer === '-'}
          onClick={() => change(answer === '-' ? '' : '-')}
        >
          No rows
        </button>
      </div>
    </fieldset>
  )
}
