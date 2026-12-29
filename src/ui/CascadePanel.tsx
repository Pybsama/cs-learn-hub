import { createElement, useState } from 'react'
import { Paintbrush } from 'lucide-react'
import {
  type Cascade,
  pigments,
  rule,
  declaration,
  styleSheet,
  colorOptions,
  pageLines,
} from '../engine/cascade'
import type { PuzzleProps } from './Puzzle'
import { Lab, Choices, TextEntry, TryCase } from './Lab'
import { PageFrame } from './PageFrame'
import { Settings } from './Settings'
import { Listing } from './Workbench'

type Props = PuzzleProps & { a: Cascade }
export function CascadeScene({ a, answer, checked, solved, help }: Props) {
  const [index, pick] = useState(0)
  const edit = a.mode === 'edit'
  const show = edit || checked || solved || help >= 2
  const { rows, rules } = styleSheet(a, edit ? answer : undefined)
  const style = rules.map(declaration).join('\n')
  const children = a.rows.map(({ tag, text, cls, id }) =>
    createElement(tag, { key: text, className: cls, id }, text),
  )
  const inside = a.inside ?? children.length
  const focus = rows[index]
  return (
    <Lab title="Style inspector" subtitle="HTML + CSS" icon={<Paintbrush aria-hidden size={20} />}>
      {show && (
        <PageFrame caption="colours.html">
          <style>{style}</style>
          <section id={a.group}>{children.slice(0, inside)}</section>
          {children.slice(inside)}
        </PageFrame>
      )}
      <Listing code={pageLines(a)} />
      {style && (
        <Listing
          code={style}
          highlight={show && focus.winner ? rules.indexOf(focus.winner) : undefined}
        />
      )}
      {show ? (
        <div className="style-inspector">
          <TryCase title="Inspect" labels={a.rows.map((r) => r.text)} index={index} pick={pick} />
          <div aria-live="polite">
            {focus.matched.map((r, i) => (
              <div key={rules.indexOf(r)}>
                <code>{r.selector}</code> · {r.score.join(' / ')}{' '}
                {r === focus.winner ? '· wins' : `· match ${i + 1}`}
              </div>
            ))}
            <b>
              {focus.color}{' '}
              {focus.inherited
                ? `from parent via ${focus.winner?.selector}`
                : !focus.winner
                  ? 'by default'
                  : ''}
            </b>
          </div>
          <small>Compare IDs, then classes, then tags. Equal weights favour the later rule here.</small>
        </div>
      ) : (
        <p>Predict from the code. Check your idea to see the page and inspect the rules.</p>
      )}
    </Lab>
  )
}
export function CascadeInput(props: Props) {
  const { a, answer, change, solved } = props
  if (a.mode === 'predict') return <Settings {...props} choices={colorOptions(a)} />
  if (a.mode === 'match')
    return (
      <fieldset className="lab-pick" disabled={solved}>
        <legend>Select all matches</legend>
        <div className="lab-buttons">
          {a.rows.map((r, i) => {
            const key = String(i + 1)
            const selected = answer.includes(key)
            return (
              <button
                type="button"
                key={r.text}
                aria-pressed={selected}
                onClick={() => change(selected ? answer.replace(key, '') : answer + key)}
              >
                {r.text}
              </button>
            )
          })}
        </div>
      </fieldset>
    )
  if (a.mode !== 'edit') return null
  const { value, error } = rule(answer)
  const old = rule(a.starter).value
  const result = styleSheet(a, answer)
  return (
    <>
      {a.suggestions && (
        <Choices
          label="Selector"
          options={a.suggestions}
          value={value?.selector ?? ''}
          onPick={(selector) =>
            change(declaration({ selector, color: value?.color ?? old?.color ?? 'teal' }))
          }
          disabled={solved}
        />
      )}
      <Choices
        label="Text colour"
        options={pigments}
        value={value?.color ?? ''}
        onPick={(color) =>
          change(declaration({ selector: value?.selector ?? old?.selector ?? 'p', color }))
        }
        disabled={solved}
      />
      <TextEntry
        {...props}
        label="Your CSS rule"
        placeholder="p { color: teal; }"
        starter={a.starter}
        info="This rule goes last."
      />
      <div className="color-report" aria-live="polite">
        {error ? (
          <span>{error}</span>
        ) : (
          result.rows.map(({ color }, i) => (
            <div key={a.rows[i].text}>
              <b>
                {a.rows[i].text} · {color}
              </b>
              <span>{a.goal[i] === color ? 'Matches' : `Aim for ${a.goal[i]}`}</span>
            </div>
          ))
        )}
      </div>
      <details className="tag-help">
        <summary>How to write a selector</summary>
        <p>
          Use h1, h2, p or section for a tag. Use .new for class="new" and #solo for id="solo". Join a
          tag to a class or ID for both, like p.new. Insert a space for a descendant, like section p. Try
          up to two parts. Ink is the starting colour.
        </p>
      </details>
    </>
  )
}
