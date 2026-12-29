import { useCourse } from './Course'
import { ArrowLeft, ArrowRight, Download, Lightbulb, RotateCcw } from 'lucide-react'
import { useRef, useState } from 'react'
import {
  compareRule,
  drawRule,
  starters,
  targets,
  type Goal,
  type Pattern,
} from '../engine/code/pattern'
import { asWord } from '../engine/postcard'
import { zeroDivisor } from '../engine/code/expression'
import { useGridKeys } from '../ui/useGridKeys'
import { Pixels } from '../ui/Puzzle'
import type { Session } from './useBook'
import { pictureUrl } from './Postcard'
import '../ui/patterns.css'

function Mini({ bits }: { bits: string }) {
  return (
    <div
      className="mini-rule"
      role="img"
      aria-label={`Picture rows, ${bits.match(/.{5}/g)?.join(', ')}`}
    >
      <Pixels width={5} pattern={bits} />
    </div>
  )
}

function Comparison({
  chosen,
  select,
  postcard,
  drawing,
  inspect,
}: {
  chosen: Goal
  select: (goal: Goal) => void
  postcard?: string
  drawing: ReturnType<typeof drawRule>
  inspect: (index: number) => void
}) {
  const [help, tell] = useState(0)
  const target = targets.find((t) => t.id === chosen)
  const bits = target?.bits ?? (chosen === 'postcard' ? postcard : undefined)
  const changes = bits ? compareRule(drawing, bits) : []
  return (
    <section className="rule-compare">
      <label>
        Compare with
        <select
          value={chosen}
          onChange={(e) => {
            tell(0)
            select(e.target.value as Goal)
          }}
        >
          <option value="free">Free drawing</option>
          {targets.map((t) => (
            <option key={t.id} value={t.id}>
              {t.title}
            </option>
          ))}
          {postcard && <option value="postcard">My postcard</option>}
        </select>
      </label>
      {!bits ? (
        <p>Try your own idea, or pick a picture to recreate. More than one rule can work.</p>
      ) : (
        <>
          <div className="pixel-comparison">
            <Mini bits={bits} />
            <div>
              <strong role="status">
                {!drawing.bits
                  ? 'Repair the stopped pixels first'
                  : changes.length === 0
                    ? 'All 25 pixels match'
                    : changes.length === 1
                      ? '1 pixel differs'
                      : `${changes.length} pixels differ`}
              </strong>
              {changes.length > 0 ? (
                <button type="button" className="bare" onClick={() => inspect(changes[0])}>
                  Inspect first difference <ArrowRight size={16} aria-hidden />
                </button>
              ) : (
                <p>Can a different rule draw the same picture?</p>
              )}
            </div>
          </div>
          {chosen === 'postcard' && (
            <p>Use your postcard as inspiration. A complex picture may need more than one short rule.</p>
          )}
          {target && (
            <>
              {help > 0 && (
                <p className="note hint" aria-live="polite">
                  {help === 1 ? target.hint : target.guide}
                  {help === 3 && (
                    <>
                      {' '}
                      Try <code>{target.solution}</code>.
                    </>
                  )}
                </p>
              )}
              {help < 3 && !!changes.length && (
                <button className="bare" type="button" onClick={() => tell((n) => n + 1)}>
                  <Lightbulb size={17} aria-hidden />
                  {['Hint', 'Guide me', 'Show solution'][help]}
                </button>
              )}
            </>
          )}
        </>
      )}
    </section>
  )
}

export function Patterns({ session }: { session: Session }) {
  const { resume } = useCourse()
  const { postcard, pattern } = session.book
  const { rule = starters[0].rule, kept, goal = 'free' } = pattern ?? {}
  const [index, focus] = useState(12)
  const [previous, remember] = useState<string>()
  const [replace, confirm] = useState<{ before: string; after: string }>()
  const grid = useRef<HTMLDivElement>(null)
  const keys = useGridKeys(5, 25, 12)
  const drawing = drawRule(rule)
  const saved = kept ? drawRule(kept) : undefined
  const { bits, cells } = drawing
  const errors = cells.flatMap((c, i) => (c.error ? [i] : []))
  const pixel = cells[index]
  const target = goal === 'postcard' ? postcard : targets.find((t) => t.id === goal)?.bits
  function edit(patch: Partial<Pattern>) {
    confirm(undefined)
    session.editPattern({ rule, kept, goal, ...patch })
  }
  function tryRule(next: string) {
    if (next === rule) return
    remember(previous ?? rule)
    edit({ rule: next })
  }
  function inspect(i: number) {
    grid.current?.querySelectorAll('button')[i]?.focus()
  }
  function copy(after: string) {
    session.editCard(after)
    location.hash = '#/lab'
  }
  return (
    <article className="page patterns">
      <a className="back" href={resume}>
        <ArrowLeft size={17} aria-hidden />
        Back to learning
      </a>
      <h1>Draw with code</h1>
      <p className="lead">
        One C expression controls 25 pixels. Each square has two numbers. <b>x</b> counts right and{' '}
        <b>y</b> counts down, starting at 0.
      </p>
      <div className="rule-studio">
        <section className="rule-input">
          <label htmlFor="paint-rule">Light a pixel when</label>
          <textarea
            id="paint-rule"
            value={rule}
            maxLength={100}
            rows={2}
            spellCheck={false}
            autoCorrect="off"
            autoCapitalize="none"
            autoComplete="off"
            aria-describedby="rule-info"
            onChange={(e) => {
              remember(undefined)
              edit({ rule: e.target.value.replace(/[\n\r]/g, ' ') })
            }}
          />
          <p id="rule-info">
            A nonzero result turns the light on.{' '}
            {rule === starters[0].rule ? (
              <>
                Try changing <code>==</code> to <code>&lt;</code>. Which side lights up?
              </>
            ) : rule === starters[1].rule ? (
              <>
                What happens to the diagonal if you change <code>&lt;</code> to <code>&lt;=</code>?
              </>
            ) : rule === starters[2].rule ? (
              <>
                Try replacing <code>x</code> with <code>y</code>. Which way will the stripes run?
              </>
            ) : (
              'Pick a square to see the result at its coordinates.'
            )}
          </p>
          <div className="rule-presets">
            {starters.map((s) => (
              <button
                key={s.title}
                type="button"
                className="secondary"
                aria-pressed={rule === s.rule}
                onClick={() => tryRule(s.rule)}
              >
                {s.title}
              </button>
            ))}
            {previous !== undefined && previous !== rule && (
              <button
                type="button"
                className="bare"
                onClick={() => {
                  edit({ rule: previous })
                  remember(undefined)
                }}
              >
                <RotateCcw size={16} aria-hidden /> Undo rule change
              </button>
            )}
          </div>
          <details>
            <summary>What can I write?</summary>
            <p>
              Use x, y, numbers and parentheses. <code>==</code> tests equality. <code>!=</code> means
              different. Compare with <code>&lt;</code>, <code>&gt;</code>, <code>&lt;=</code> or{' '}
              <code>&gt;=</code>.
            </p>
            <p>
              Combine conditions with <code>&amp;&amp;</code> for both, <code>||</code> for either and{' '}
              <code>!</code> for the opposite. Use <code>+</code>, <code>-</code>, <code>*</code>,{' '}
              <code>/</code> and <code>%</code> for arithmetic. For whole numbers, <code>/</code> drops
              the fraction and <code>%</code> gives the remainder.
            </p>
            <p>
              This simulation takes one short expression, up to 100 characters and 64 tokens. Variables,
              numbers and operators are examples of tokens. No declarations or semicolon needed.
            </p>
            <a href="#/learn/c-branch">Explore conditions in C</a>
          </details>
        </section>
        <section className="rule-display" aria-label="Live picture">
          <div className="rule-display-top">
            <b>Pixel display</b>
            <span>C simulation</span>
          </div>
          <div className="rule-grid" ref={grid} data-key-grid>
            <span className="axis-corner" aria-hidden>
              x →<br />y ↓
            </span>
            {[0, 1, 2, 3, 4].map((x) => (
              <span aria-hidden key={x} data-lit={x === pixel.x}>
                {x}
              </span>
            ))}
            {cells.map(({ x, y, error, value }, i) => {
              const props = keys(i)
              const state = error ? 'stopped' : value ? 'on' : 'off'
              const mark = error ? '?' : value ? '1' : '0'
              return (
                <div className="rule-tile" key={`${x}-${y}`}>
                  {x === 0 && (
                    <span aria-hidden data-lit={y === pixel.y}>
                      {y}
                    </span>
                  )}
                  <button
                    type="button"
                    {...props}
                    aria-pressed={index === i}
                    data-state={state}
                    aria-label={`${mark} · Inspect x ${x}, y ${y}, ${state}`}
                    onFocus={() => {
                      props.onFocus()
                      focus(i)
                    }}
                    onClick={() => inspect(i)}
                  >
                    {mark}
                  </button>
                </div>
              )
            })}
          </div>
          <p className="pixel-details">Pick a square or use the arrow keys to trace the rule.</p>
          <div className="pixel-calculation" aria-live="polite">
            <div>
              <strong>
                x = {pixel.x} · y = {pixel.y}
              </strong>
              <span>{pixel.error ? 'Stopped' : pixel.value ? 'On' : 'Off'}</span>
            </div>
            {pixel.steps.length > 0 && <code>{pixel.steps.join('\n')}</code>}
            {pixel.error ? (
              <p>{pixel.error}</p>
            ) : (
              <p>
                {pixel.value
                  ? `${pixel.value} is nonzero, so this pixel lights up.`
                  : 'A zero result leaves this pixel dark.'}
              </p>
            )}
            {target && (
              <p>In the other picture this pixel should be {target[index] === '1' ? 'on' : 'off'}.</p>
            )}
          </div>
        </section>
        <div className="rule-project">
          {errors.length > 0 && (
            <div className="note notice">
              <strong role="status">
                {errors.length} {errors.length === 1 ? 'pixel' : 'pixels'} stopped
              </strong>
              <p>{cells[errors[0]].error}</p>
              {cells[errors[0]].error === zeroDivisor && (
                <p>
                  To skip a division when the divisor is zero, test the divisor first. With{' '}
                  <code>&amp;&amp;</code>, the right side only runs when the left side is true.
                </p>
              )}
              <button type="button" className="bare" onClick={() => inspect(errors[0])}>
                Inspect first problem
              </button>
            </div>
          )}
          <Comparison
            chosen={goal}
            select={(goal) => edit({ goal })}
            postcard={postcard}
            drawing={drawing}
            inspect={inspect}
          />
          <section className="kept-rule">
            {saved?.bits && (
              <div className="pixel-comparison">
                <Mini bits={saved.bits} />
                <div>
                  <strong>Kept rule</strong>
                  <code>{kept}</code>
                </div>
              </div>
            )}
            <div className="actions">
              <button
                type="button"
                className="secondary"
                disabled={!bits || kept === rule}
                onClick={() => edit({ kept: rule })}
              >
                {kept ? 'Update kept version' : 'Keep this version'}
              </button>
              {kept && (
                <button
                  type="button"
                  className="bare"
                  disabled={kept === rule}
                  onClick={() => tryRule(kept)}
                >
                  <RotateCcw size={16} aria-hidden />
                  Restore kept rule
                </button>
              )}
            </div>
            <p>
              {session.warning
                ? 'Your changes are in this tab.'
                : 'Your rule and one kept version stay in this browser.'}{' '}
              This is free play. No lesson attempt is recorded.
            </p>
          </section>
        </div>
      </div>
      {bits && (
        <div className="rule-export">
          <div>
            <h2>Take your picture with you</h2>
            <p>
              Postcard code <code>{asWord(bits)}</code> · The picture file contains just the pixels.
            </p>
          </div>
          <div className="actions">
            <a className="primary" href={pictureUrl(bits)} download={`${asWord(bits)}.svg`}>
              <Download size={18} aria-hidden />
              Save picture
            </a>
            <button
              type="button"
              className="secondary"
              onClick={() =>
                postcard && bits !== postcard ? confirm({ before: postcard, after: bits }) : copy(bits)
              }
            >
              Use on postcard
            </button>
          </div>
          {replace && postcard === replace.before && bits === replace.after && (
            <div className="note notice">
              <p>
                This replaces your postcard <code>{asWord(postcard)}</code> with{' '}
                <code>{asWord(bits)}</code>. Keep the old code to draw it again.
              </p>
              <div className="actions">
                <button type="button" className="secondary" onClick={() => confirm(undefined)}>
                  Cancel
                </button>
                <button type="button" className="primary" onClick={() => copy(bits)}>
                  Replace postcard
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </article>
  )
}
