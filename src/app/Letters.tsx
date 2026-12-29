import { useCourse } from './Course'
import { useLayoutEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Undo2 } from 'lucide-react'
import { Ferry } from '../art/Ferry'
import { encodeName, sampleNames, showByte, signSizes, type Sign } from '../engine/letters'
import '../ui/letters.css'

function amount(value: number, noun = 'byte') {
  return `${value} ${noun}${value === 1 ? '' : 's'}`
}
function fit(spare: number) {
  if (!spare) return 'Fits exactly'
  return spare < 0 ? `${amount(-spare)} short` : `${amount(spare)} free`
}
function label(text: string) {
  if (text === ' ') return 'Space'
  if (/^[\p{White_Space}\p{Cf}]+$/u.test(text)) return 'Invisible'
  return /^\p{Mark}/u.test(text) ? `◌${text}` : text
}
function Symbols({
  sign,
  selected,
  pick,
}: {
  sign: Sign
  selected: number | null
  pick: (index: number | null) => void
}) {
  const group = selected === null ? undefined : sign.groups[selected]
  const unit = sign.clustered ? 'Symbol' : 'Code point'
  return (
    <fieldset className="sign-keys" aria-label="Inspect the name">
      {Array.from(sign.groups.entries(), ([i, { text }]) => (
        <button
          type="button"
          key={`${unit}-${i + 1}`}
          aria-pressed={selected === i}
          aria-label={`${unit} ${i + 1}, ${label(text)}`}
          onClick={() => pick(i)}
        >
          <bdi>{label(text)}</bdi>
        </button>
      ))}
      <button type="button" aria-pressed={!group} onClick={() => pick(null)}>
        <code>\0</code>
        <span className="sr-only"> Stop byte</span>
      </button>
    </fieldset>
  )
}

function Tape({ sign, selected, base }: { sign: Sign; selected: number | null; base: number }) {
  const size = sign.cells.length + sign.spare
  return (
    <ol className="sign-tape" data-base={base} aria-label="Proposed bytes, starting at index zero">
      {Array.from(Array(Math.max(sign.cells.length, size)).keys(), (i) => {
        const cell = sign.cells[i]
        const over = i >= size
        const active = cell?.group === selected
        return (
          <li key={`byte-${i}`} data-active={active} data-over={over} data-unused={!cell}>
            <span>
              <span className="sr-only">Index </span>
              {i}
            </span>
            {cell ? (
              <>
                <strong>{showByte(cell.byte, base)}</strong>
                {cell.group === null ? (
                  <span>Stop</span>
                ) : (
                  <span className="sr-only">
                    {sign.clustered ? 'Symbol' : 'Code point'} {cell.group + 1}
                  </span>
                )}
                {over && <span className="sr-only">Out of room</span>}
                {active && <span className="sr-only">Selected</span>}
              </>
            ) : (
              <span>Free</span>
            )}
          </li>
        )
      })}
    </ol>
  )
}

function Inspect({
  sign,
  selected,
  base,
  announce,
}: {
  sign: Sign
  selected: number | null
  base: number
  announce: boolean
}) {
  const group = selected === null ? undefined : sign.groups[selected]
  const count = group?.points.reduce((sum, p) => sum + p.bytes.length, 0)
  return (
    <div className="sign-focus" aria-live={announce ? 'polite' : 'off'} aria-atomic="true">
      {group && count ? (
        <>
          <p>
            <bdi>{label(group.text)}</bdi> uses {amount(group.points.length, 'code point')} and{' '}
            {amount(count)}.
          </p>
          {Array.from(group.points.entries(), ([i, { bytes, code }]) => (
            <div key={`${code}-${i}`}>
              <code>{code}</code>
              <ArrowRight aria-hidden size={16} />
              <span className="sr-only">encoded as </span>
              <code>{bytes.map((b) => showByte(b, base)).join(' ')}</code>
            </div>
          ))}
          {group.text === '0' && (
            <p>The digit 0 has value 48 in decimal. The stop byte has value zero.</p>
          )}
          {group.text === 'e\u0301' && <p>The second code point adds the accent to the e.</p>}
        </>
      ) : (
        <p>
          In C, <code>strlen</code> counts bytes before the first zero. For this full name it gives{' '}
          {sign.length}. The stop byte needs one more place.
        </p>
      )}
    </div>
  )
}

function TwoSymbols({ sign }: { sign: Sign }) {
  const two = sign.groups.length === 2
  const six = sign.cells.length === 6
  const success = two && six
  const hasSingle = sign.groups.some((g) => g.points.length === 1 && g.points[0].bytes.length === 1)
  const another = hasSingle ? 'three bytes and two' : 'four bytes and one'
  return (
    <section className="sign-goal">
      <h2>A name of your own</h2>
      <p>Can you make a two-symbol name that takes exactly six bytes, including the stop?</p>
      <p className="sign-target">
        {success
          ? `Two symbols fill the six-byte sign. Try a pair that uses ${another}.`
          : `You have ${amount(sign.groups.length, 'symbol')} and ${amount(sign.cells.length)} including the stop.`}
      </p>
      <details>
        <summary>Give me a hint</summary>
        <p>Save one byte for the stop. How could you share five bytes between two symbols?</p>
        <details>
          <summary>Show a starting point</summary>
          <p>Start with the wave emoji. It takes four bytes. Which letters take just one?</p>
          <details>
            <summary>See one name</summary>
            <p>
              🌊A needs four bytes for 🌊, one for A and one for the stop. Try a three-byte symbol with a
              two-byte one next.
            </p>
          </details>
        </details>
      </details>
    </section>
  )
}

export function Letters() {
  const [visit, newVisit] = useState(0)
  useLayoutEffect(() => {
    // Back can win the race with the router. A round trip in one frame
    // still ends the visit, including the text held by Undo.
    const leave = (event: HashChangeEvent) => {
      if (/#\/letters(?:\/|$)/.test(event.oldURL)) newVisit((n) => n + 1)
    }
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) newVisit((n) => n + 1)
    }
    window.addEventListener('hashchange', leave)
    window.addEventListener('pageshow', restore)
    return () => {
      window.removeEventListener('hashchange', leave)
      window.removeEventListener('pageshow', restore)
    }
  }, [])
  return <SignEditor key={visit} />
}

function SignEditor() {
  const { resume } = useCourse()
  const [name, setName] = useState(sampleNames[0])
  const [previous, remember] = useState<string>()
  const [capacity, resize] = useState(6)
  const [base, show] = useState(16)
  const [picked, pick] = useState<number | null>()
  const sign = encodeName(name, capacity)
  const selected =
    picked === undefined ? (sign.ok && sign.groups.length ? sign.groups.length - 1 : null) : picked
  function edit(value: string) {
    if (value === name) return
    remember(name)
    setName(value)
    pick(undefined)
  }
  const accent = name === 'Café' || name === 'Cafe\u0301'
  const join = sign.ok && name !== name.normalize()
  return (
    <article className="page letters">
      <a className="back" href={resume}>
        <ArrowLeft size={17} aria-hidden /> Back to learning
      </a>
      <h1>Inside a letter</h1>
      <p className="lead">
        Café fits on a six-byte ferry sign. Will it still fit if the accent gets its own number?
      </p>
      <div className="sign-shop">
        <section className="sign-editor" aria-label="Name the ferry">
          <Ferry name={sign.ok ? name : ''} fits={sign.ok && sign.spare >= 0} />
          <div className="sign-form">
            <div className="sign-row">
              <label htmlFor="ferry-name">Ferry name</label>
              <button
                type="button"
                className="bare"
                disabled={previous === undefined}
                onClick={() => {
                  if (previous !== undefined) edit(previous)
                }}
              >
                <Undo2 size={16} aria-hidden /> Undo change
              </button>
            </div>
            <input
              id="ferry-name"
              value={name}
              onChange={(e) => edit(e.target.value)}
              dir="auto"
              autoCapitalize="off"
              spellCheck="false"
              autoComplete="off"
              aria-invalid={!sign.ok}
              aria-describedby={sign.ok ? 'sign-count sign-privacy' : 'sign-error'}
            />
            {sign.ok ? (
              <p id="sign-count" data-over={sign.spare < 0}>
                {sign.cells.length} of {capacity} bytes including the stop
              </p>
            ) : (
              <p id="sign-error" role="alert">
                {sign.error}
              </p>
            )}
            {sign.ok && sign.alternate !== undefined && (
              <button type="button" className="primary" onClick={() => edit(sign.alternate ?? name)}>
                {accent
                  ? join
                    ? 'Join the accent'
                    : 'Split the accent'
                  : join
                    ? 'Try composed form'
                    : 'Try decomposed form'}
              </button>
            )}
            <fieldset className="sign-examples" aria-label="Try a name">
              {sampleNames.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => edit(s)}
                  aria-label={`Try ${s}`}
                  aria-pressed={s === name}
                >
                  {s}
                </button>
              ))}
            </fieldset>
            <p id="sign-privacy">Your text clears when you leave this page.</p>
          </div>
        </section>
        <section className="sign-reader" aria-label="Read the proposed sign">
          <div className="sign-row">
            <h2>Inside the sign</h2>
            <label>
              Sign size
              <select value={capacity} onChange={(e) => resize(Number(e.target.value))}>
                {signSizes.map((size) => (
                  <option key={size} value={size}>
                    {size} bytes
                  </option>
                ))}
              </select>
            </label>
          </div>
          {sign.ok ? (
            <>
              <div className="sign-result" data-over={sign.spare < 0} role="status">
                <strong>{fit(sign.spare)}</strong>
                <span>{amount(sign.length)} for the name + 1 to stop</span>
                {sign.clustered && (
                  <span className="sr-only">
                    {amount(sign.groups.length, 'symbol')}, {amount(sign.points, 'code point')}
                  </span>
                )}
              </div>
              <div className="sign-stats">
                {sign.clustered && <> {amount(sign.groups.length, 'symbol')} · </>}
                {amount(sign.points, 'code point')}
              </div>
              <p>Pick a {sign.clustered ? 'symbol' : 'code point'} to see its bytes.</p>
              <Symbols sign={sign} selected={selected} pick={pick} />
              <div className="sign-row">
                <h3>UTF-8 bytes</h3>
                <label>
                  <span className="sr-only">Show bytes as</span>
                  <select value={base} onChange={(e) => show(Number(e.target.value))}>
                    <option value={16}>Hex</option>
                    <option value={10}>Decimal</option>
                    <option value={2}>Binary</option>
                  </select>
                </label>
              </div>
              <Tape sign={sign} selected={selected} base={base} />
              {sign.spare < 0 && (
                <p className="sign-warning">
                  The dashed {sign.spare === -1 ? 'slot is' : 'slots are'} outside the sign. The whole
                  name and stop must fit.
                </p>
              )}
              <Inspect sign={sign} selected={selected} base={base} announce={picked !== undefined} />
            </>
          ) : (
            <p className="sign-warning">Check the name before reading its bytes.</p>
          )}
        </section>
      </div>
      <div className="sign-after">
        {sign.ok && sign.clustered && <TwoSymbols sign={sign} />}
        <section>
          <h2>How the sign reads text</h2>
          <p>
            Unicode assigns numbers called <strong>code points</strong>. UTF-8 writes each one in one to
            four bytes. Each byte has eight bits. This ferry uses a C string with a final zero byte,
            written <code>\0</code>.
          </p>
          <details>
            <summary>Why can two names look the same?</summary>
            <p>
              The é in Café can be one code point, or an e followed by a combining accent. The two forms
              are equivalent in Unicode. Their UTF-8 bytes differ.
            </p>
            <p>
              {sign.ok && !sign.clustered
                ? 'This browser can show code points but cannot group them into symbols here.'
                : 'Here a symbol is a grapheme cluster, the browser’s estimate of what a reader sees as a single character. That can include several code points. Some fonts draw them separately.'}
            </p>
            <p>
              Hex writes one byte with two digits, using A to F for ten to fifteen. Switch to decimal or
              binary to see the same value another way.
            </p>
          </details>
        </section>
      </div>
      <nav className="actions" aria-label="Keep experimenting">
        <a className="secondary" href="#/learn/codes">
          Secret messages
        </a>
        <a className="secondary" href="#/learn/strings">
          Where strings end
        </a>
        <a className="exit" href="#/pause">
          Stop here
        </a>
      </nav>
    </article>
  )
}
