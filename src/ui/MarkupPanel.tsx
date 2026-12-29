import { createElement, useState } from 'react'
import { Braces, RotateCcw } from 'lucide-react'
import {
  type Markup,
  type Piece,
  type Hold,
  parseMarkup,
  meaning,
  retag,
  tags,
  markupLimit,
} from '../engine/markup'
import { Lab, Choices } from './Lab'
import type { PuzzleProps } from './Puzzle'
import { PageFrame } from './PageFrame'

type Props = PuzzleProps & { a: Markup }
function renderMarkup(nodes: Piece[], activate: (msg: string) => void): React.ReactNode {
  return nodes.map((node) => {
    if (typeof node === 'string') return node
    const props =
      node.tag === 'button'
        ? {
            type: 'button',
            onClick: (e: React.MouseEvent<HTMLButtonElement>) =>
              activate(e.currentTarget.textContent.trim()),
          }
        : {}
    return createElement(node.tag, { key: node.start, ...props }, renderMarkup(node.children, activate))
  })
}

function PageContents({ children }: { children: Piece[] }) {
  const [activated, setActivated] = useState('')
  return (
    <>
      <PageFrame>{renderMarkup(children, setActivated)}</PageFrame>
      <div role="status" className="page-action">
        {activated
          ? `Activated ${activated}`
          : 'Try a button or disclosure here. Actions stay in this preview.'}
      </div>
    </>
  )
}
function outline(nodes: Piece[]): React.ReactNode {
  return nodes.map((node) =>
    typeof node === 'string' ? null : (
      <li key={node.start}>
        <code>&lt;{node.tag}&gt;</code> {meaning[node.tag]}
        {node.children.some((child) => typeof child !== 'string') && <ul>{outline(node.children)}</ul>}
      </li>
    ),
  )
}
export function MarkupScene({ answer }: Props) {
  const { children, elements, error } = parseMarkup(answer)
  const actions = elements.some((e) => e.tag === 'button' || e.tag === 'details')
  return (
    <Lab title="Page preview" subtitle="HTML" icon={<Braces size={20} aria-hidden />} theme="iris">
      {error ? (
        <div className="page-problem" aria-live="polite">
          {error}
        </div>
      ) : actions ? (
        <PageContents key={answer}>{children}</PageContents>
      ) : (
        <PageFrame>{renderMarkup(children, () => {})}</PageFrame>
      )}
      {!error && elements.length > 0 && (
        <div className="page-tree">
          <b>Inside the page</b>
          <ul>{outline(children)}</ul>
        </div>
      )}
    </Lab>
  )
}
function label(e: Hold) {
  return `<${e.tag}> ${e.children
    .filter((c) => typeof c === 'string')
    .join('')
    .trim()}`
}
export function MarkupInput({ a, answer, change, solved }: Props) {
  const { elements } = parseMarkup(answer)
  const [index, setIndex] = useState(0)
  const active = elements[index] ? index : 0
  return (
    <div className="code-input html-editor">
      {a.swap && elements.length > 0 && (
        <>
          <fieldset className="lab-pick element-picker" disabled={solved}>
            <legend>Choose an element</legend>
            {elements.map((element, i) => (
              <label key={element.start}>
                <input type="radio" name="element" checked={active === i} onChange={() => setIndex(i)} />
                <span>
                  {i + 1} · {label(element)}
                </span>
              </label>
            ))}
          </fieldset>
          <Choices
            label="Change both tags"
            disabled={solved}
            options={a.swap.map((tag) => `<${tag}>`)}
            value={`<${elements[active].tag}>`}
            onPick={(option) => {
              const tag = a.swap?.find((t) => option === `<${t}>`)
              if (tag) change(retag(answer, active, tag))
            }}
          />
        </>
      )}
      <label className="field">
        Page HTML
        <textarea
          rows={Math.min(10, Math.max(4, a.starter.split('\n').length + 1))}
          maxLength={markupLimit}
          spellCheck={false}
          autoCorrect="off"
          autoCapitalize="none"
          autoComplete="off"
          value={answer}
          onChange={(e) => change(e.target.value)}
          disabled={solved}
        />
      </label>
      <div className="edit-info">
        <span>Keep the words in order.</span>
        <button
          type="button"
          className="bare"
          onClick={() => {
            change(a.starter)
            setIndex(0)
          }}
          disabled={solved || answer === a.starter}
        >
          <RotateCcw size={15} aria-hidden /> Restore
        </button>
      </div>
      <details className="tag-help">
        <summary>Tags in this lab</summary>
        <p>
          Pair each opening tag with an ending like &lt;/p&gt;. This small HTML subset uses plain text
          and explicit closing tags. Leave out attributes.
        </p>
        {tags.map((t) => (
          <div key={t}>
            <code>&lt;{t}&gt;</code> {meaning[t]}
          </div>
        ))}
      </details>
    </div>
  )
}
