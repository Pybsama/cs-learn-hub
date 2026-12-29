import { useGridKeys } from './useGridKeys'
import { useCourse } from '../app/Course'
import { RuleScene, RuleInput } from './RulePanel'
import { Dock, DockProgram } from './Dock'
import { Glyph } from '../art/Glyph'
import { Harbour } from '../art/Harbour'
import { bitSum, places } from '../engine/base'
import {
  codeFor,
  codeWidth,
  decode,
  groups,
  lightPattern,
  printed,
  scans,
} from '../engine/representations'
import type { Activity, CodeActivity, PixelActivity, Task } from '../engine/types'
import { Readout, Switches } from './Switches'

export interface PuzzleProps {
  task: Task
  answer: string
  change: (value: string) => void
  solved: boolean
  checked: boolean
  showingFeedback: boolean
  workshop?: string
  help: number
}

export function Scene(props: PuzzleProps) {
  const { task, answer, solved } = props
  const { panels } = useCourse()
  if (panels && !['rule', 'route', 'switches', 'read', 'code', 'pixel'].includes(task.activity.kind))
    return <panels.Scene {...props} />
  if (task.activity.kind === 'rule') return <RuleScene key={task.id} rule={task.activity} {...props} />
  if (task.activity.kind === 'route') return <Dock key={task.id} route={task.activity} {...props} />
  const a = task.activity
  const light =
    a.kind === 'switches'
      ? bitSum(answer)
      : a.kind === 'read' && (!a.cover || solved)
        ? bitSum(a.pattern)
        : 6
  return (
    <div className="scene">
      <Harbour signal={light} sent={solved} />
      {a.kind === 'code' && (
        <div className="overlay radio-overlay">
          <div className="display">
            <p>
              <Glyph name="Radio" size={19} /> {a.mode === 'encode' ? 'Receiver' : 'Incoming signal'}
            </p>
            <div className="screen" aria-live="polite">
              {a.mode === 'encode'
                ? a.live || solved
                  ? decode(answer, a.alphabet)
                  : '··'
                : groups(a.word, a.alphabet).join(a.grouped ? ' ' : '')}
            </div>
          </div>
        </div>
      )}
      {a.kind === 'pixel' && (
        <div className="overlay pixel-overlay" aria-hidden>
          <div className="display">
            <Pixels
              pattern={a.mode === 'paint' ? answer : lightPattern(a.rows, a.light)}
              width={a.rows[0].length}
            />
          </div>
        </div>
      )}
    </div>
  )
}

export function Puzzle(props: PuzzleProps) {
  const { task, answer, change, solved, help } = props
  const { panels } = useCourse()
  if (panels && !['rule', 'route', 'switches', 'read', 'code', 'pixel'].includes(task.activity.kind))
    return <panels.Input {...props} />
  if (task.activity.kind === 'rule') return <RuleInput rule={task.activity} {...props} />
  if (task.activity.kind === 'route') return <DockProgram route={task.activity} {...props} />
  const a = task.activity
  switch (a.kind) {
    case 'switches':
      return (
        <Switches bits={answer} start={a.start} total={a.showTotal} change={change} locked={solved} />
      )
    case 'read':
      return (
        <Readout
          pattern={a.pattern}
          cover={solved ? undefined : a.cover}
          labelled={a.placeLabels || help >= 2}
          answer={answer}
          change={change}
          locked={solved}
        />
      )
    case 'code':
      return <Codebook a={a} answer={answer} locked={solved} change={change} help={help} />
    case 'pixel':
      return <Panel a={a} answer={answer} locked={solved} change={change} checked={props.checked} />
  }
}

export function flip(bits: string, index: number) {
  return bits.slice(0, index) + (bits[index] === '1' ? '0' : '1') + bits.slice(index + 1)
}
interface Props<A extends Activity> {
  a: A
  answer: string
  change: (value: string) => void
  locked: boolean
}

function Codebook({ a, answer, change, locked, help }: Props<CodeActivity> & { help: number }) {
  const { alphabet, word } = a
  const width = codeWidth(alphabet)
  const pattern = groups(word, alphabet).join(a.grouped || help > 1 ? ' ' : '')
  return (
    <div className="radio-task">
      <div className="book-table">
        {[...alphabet].map((letter) => (
          <div key={letter}>
            <b>{letter}</b>
            <span>{codeFor(letter, alphabet)}</span>
          </div>
        ))}
      </div>
      {a.mode === 'encode' ? (
        <>
          <div className="code-groups">
            {[...word].map((letter, i) => {
              const firstBit = i * width
              return (
                <div key={firstBit}>
                  <span>{letter}</span>
                  <div className="digits">
                    {[...answer.slice(i * width, (i + 1) * width)].map((digit, j) => {
                      const pos = i * width + j
                      return (
                        <button
                          type="button"
                          aria-label={`Bit ${pos + 1}, ${digit}`}
                          disabled={locked}
                          aria-pressed={digit === '1'}
                          onClick={() => change(flip(answer, pos))}
                          key={`bit-${pos}`}
                        >
                          {digit}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
          <p className="radio-status" aria-live="polite">
            {a.live
              ? `Received word — ${decode(answer, alphabet)}`
              : groups(decode(answer, alphabet), alphabet).join(' ')}
          </p>
        </>
      ) : (
        <>
          <p className="received">
            <span>Received</span>
            <code>{pattern}</code>
          </p>
          <label className="field">
            Your message
            <input
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              disabled={locked}
              maxLength={20}
              placeholder="Type the letters"
              value={answer}
              onChange={(e) => change(e.target.value)}
            />
          </label>
        </>
      )}
    </div>
  )
}

export function Pixels({ pattern, width }: { pattern: string; width: number }) {
  return (
    <div className="dots" style={{ gridTemplateColumns: `repeat(${width}, 1fr)` }}>
      {[...pattern].map((digit, i) => {
        const cell = [Math.floor(i / width), i % width].join('-')
        return <i key={cell} data-lit={digit === '1'} />
      })}
    </div>
  )
}

export function PixelButtons({
  answer,
  width,
  change,
  locked,
  labels,
  alphabet,
}: {
  answer: string
  width: number
  change: (s: string) => void
  locked: boolean
  labels?: string[]
  alphabet?: string
}) {
  const cellKeys = useGridKeys(width, answer.length)
  const weights = alphabet && places(answer.slice(0, width))
  return (
    <>
      {!locked && (
        <p className="grid-guide">
          {weights && 'Each lit pixel adds the number above it. '}
          Tap a pixel or use the arrow keys and Space.
        </p>
      )}
      <div className="pixel-board" data-key-grid="">
        {weights && (
          <div className="place-key" aria-hidden="true">
            {weights.map((value) => (
              <span key={value}>{value}</span>
            ))}
            <b>Code</b>
          </div>
        )}
        {Array.from({ length: answer.length / width }, (_, r) => {
          const row = r + 1
          const bits = answer.slice(r * width, r * width + width)
          const value = bitSum(bits)
          return (
            <div className="pixel-line" key={`line-${row}`}>
              {labels && <code>{labels[r]}</code>}
              {[...bits].map((bit, c) => {
                const col = c + 1
                return (
                  <button
                    type="button"
                    disabled={locked}
                    key={`column-${col}`}
                    {...cellKeys(r * width + c)}
                    aria-description={
                      weights
                        ? `Adds ${weights[c]} when lit.`
                        : labels
                          ? `Row ${row} code · ${[...labels[r]].join(' ')}`
                          : undefined
                    }
                    aria-label={`Row ${row}, column ${col}`}
                    aria-pressed={bit === '1'}
                    onClick={() => change(flip(answer, r * width + c))}
                  >
                    {bit === '1' ? '●' : '○'}
                  </button>
                )
              })}
              {alphabet && (
                <span className="row-code" aria-hidden="true">
                  {value} → <b>{alphabet[value]}</b>
                </span>
              )}
            </div>
          )
        })}
      </div>
    </>
  )
}

function DotRow({ row, lights, direction }: { row: number; lights: string; direction?: boolean }) {
  const selected = direction !== undefined
  return (
    <div className={selected ? 'marked' : ''}>
      <span>
        <span className="sr-only">Row </span>
        {row + 1}
      </span>
      <span className="sr-only">
        {[...lights].map((v) => (v === '1' ? 'lit' : 'dark')).join(', ')}.
        {selected && (direction ? ' Read from right to left.' : ' Read from left to right.')}
      </span>
      <Pixels pattern={lights} width={lights.length} />
      {selected && <b aria-hidden>{direction ? '←' : '→'}</b>}
    </div>
  )
}

function Panel({ a, answer, change, locked, checked }: Props<PixelActivity> & { checked: boolean }) {
  const paint = a.mode === 'paint'
  const lines = paint ? [] : scans(a)
  const proof = checked ? printed(a, answer) : []
  return (
    <div className="panel-task">
      <div className="pixel-rule">
        <i className="lit" />
        {a.light} = lit <i />
        {a.light === '1' ? 0 : 1} = dark
        {paint && (
          <button
            type="button"
            className="bare reset"
            disabled={locked || !answer.includes('1')}
            aria-label="Clear picture"
            onClick={() => change('0'.repeat(answer.length))}
          >
            <Glyph name="RotateCcw" size={16} />
          </button>
        )}
      </div>
      {paint ? (
        <PixelButtons
          answer={answer}
          width={a.rows[0].length}
          change={change}
          locked={locked}
          labels={a.rows}
        />
      ) : (
        <>
          <div className="read-row">
            {a.rows.map((row, r) => {
              const values = lightPattern([row], a.light)
              const number = r + 1
              return (
                <DotRow
                  key={number}
                  lights={values}
                  row={r}
                  direction={lines.find((s) => s.row === r)?.reverse}
                />
              )
            })}
          </div>
          <label className="field">
            Bits for {lines.length === 1 ? `row ${a.row + 1}` : `rows ${a.row + 1} and ${a.row + 2}`}
            <input
              value={answer}
              inputMode="numeric"
              autoComplete="off"
              maxLength={16}
              disabled={locked}
              onChange={(e) => change(e.target.value)}
              placeholder="Enter zeros and ones"
            />
          </label>
          {proof.length > 0 && (
            <div className="print-proof" aria-live="polite">
              <p>What your bits print</p>
              <div className="read-row">
                {proof.map(({ row, lights }) => (
                  <DotRow key={row} row={row} lights={lights} />
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
