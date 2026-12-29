import { Glyph } from '../art/Glyph'
import { useState, type ReactNode } from 'react'
import { bitSum, places, inspectSignal, type SignalRule } from '../engine/signal'

export function Switches({
  bits,
  change,
  total = true,
  start,
  locked,
  comparison,
}: {
  bits: string
  change: (value: string) => void
  total?: boolean
  start: string
  locked: boolean
  comparison?: ReactNode
}) {
  const weights = places(bits)
  const sum = weights.filter((_, i) => bits[i] === '1')
  return (
    <div className="switchboard">
      <div className="switches">
        {weights.map((weight, i) => {
          const on = bits[i] === '1'
          return (
            <button
              type="button"
              aria-label={comparison ? `Test switch ${weight}` : `Switch ${weight}`}
              aria-pressed={on}
              className="switch"
              key={weight}
              disabled={locked}
              onClick={() => change(bits.slice(0, i) + (on ? '0' : '1') + bits.slice(i + 1))}
            >
              <span className="weight">{weight}</span>
              <span className="slider" aria-hidden="true">
                <span />
              </span>
            </button>
          )
        })}
      </div>
      <div className="sum">
        {!comparison && <Glyph name="Radio" size={19} />}
        <span role={comparison ? 'status' : undefined} aria-live="polite" aria-atomic="true">
          {comparison ??
            (total ? (
              <>
                <span className="sr-only">Bits {[...bits].join(', ')}. </span>
                <span className="sr-only">Your signal is {bitSum(bits)}.</span>
                <span aria-hidden="true">
                  Signal <b className="signal-bits">{bits}</b> →{' '}
                  <b className="signal-equation">
                    {sum.length > 1 && <span>{sum.join(' + ')} =&nbsp;</span>}
                    {bitSum(bits)}
                  </b>
                </span>
              </>
            ) : (
              <>
                Pattern <b>{bits}</b>
              </>
            ))}
        </span>
        {!locked && (
          <button
            type="button"
            className="bare reset"
            aria-label={comparison ? 'Reset test switches' : 'Reset switches'}
            title="Reset switches"
            disabled={start === bits}
            onClick={() => change(start)}
          >
            <Glyph name="RotateCcw" size={17} />
          </button>
        )}
      </div>
    </div>
  )
}

export function SignalLab({
  target,
  start,
  answer,
}: {
  target: SignalRule
  start: string
  answer: string
}) {
  const [bits, change] = useState(answer)
  const { count, value, peers, works } = inspectSignal(target, start, bits)
  const changes = 'changes' in target
  const goal = changes ? `${target.min} to ${target.max}` : `at least ${target.min}`
  const cost = changes
    ? `${count} change${count === 1 ? '' : 's'} from ${start}`
    : `${count} light${count === 1 ? '' : 's'} on`
  return (
    <details className="signal-lab">
      <summary>{changes ? 'How many switches changed?' : 'Could one light be enough?'}</summary>
      <p>
        Try a copy. Aim for {goal}. Your answer stays {answer}.
      </p>
      <Switches
        start={start}
        bits={bits}
        change={change}
        locked={false}
        comparison={
          <>
            <b>
              {bits} gives {value}
            </b>{' '}
            · {cost}.{works ? ' Fits the original rule.' : ''}
          </>
        }
      />
      {peers.length > 1 && (
        <details>
          <summary>Compare {peers.length} patterns</summary>
          <p>
            {peers.some((p) => p.fits)
              ? `Each uses the same number of ${changes ? 'changes' : 'lights'}. Which values fit?`
              : changes
                ? `None falls in the range ${goal}.`
                : `None reaches ${target.min}. The biggest signal here is ${peers.at(-1)?.value}.`}
          </p>
          <div className="signal-peers">
            {peers.map((p) => (
              <button
                type="button"
                key={p.bits}
                aria-pressed={bits === p.bits}
                onClick={() => change(p.bits)}
              >
                <code>{p.bits}</code> = {p.value}
              </button>
            ))}
          </div>
        </details>
      )}
    </details>
  )
}

export function Readout({
  pattern,
  cover,
  labelled,
  answer,
  change,
  locked,
}: {
  pattern: string
  cover?: { index: number; above: number }
  labelled: boolean
  answer: string
  change: (value: string) => void
  locked: boolean
}) {
  const digit = (i: number) => (cover?.index === i ? 'hidden' : pattern[i])
  return (
    <div className="reading">
      {cover && (
        <p className="gauge-clue">
          The reading is above <b>{cover.above}</b>.
        </p>
      )}
      <div
        className="lamps"
        aria-label={`Display from left to right, ${
          labelled
            ? places(pattern)
                .map((w, i) => `${w} place is ${digit(i)}`)
                .join(', ')
            : [...pattern].map((_, i) => digit(i)).join(', ')
        }`}
        role="img"
      >
        {places(pattern).map((w, i) => (
          <div key={w} className="lamp" data-on={digit(i) === '1'} data-covered={cover?.index === i}>
            {labelled && <span>{w}</span>}
            <i />
            {cover?.index === i ? '?' : pattern[i]}
          </div>
        ))}
      </div>
      <label className="field">
        Your reading
        <input
          inputMode="numeric"
          autoComplete="off"
          maxLength={10}
          value={answer}
          disabled={locked}
          placeholder="Enter a number"
          onChange={(e) => change(e.target.value)}
        />
      </label>
    </div>
  )
}
