import { FileDigit } from 'lucide-react'
import { type File, fileText, readWindow, nibble, guardView, guardCode, fileStart } from '../engine/file'
import { Lab, TextEntry } from './Lab'
import { Listing } from './Workbench'
import type { PuzzleProps } from './Puzzle'
import './file.css'
type Props = PuzzleProps & { a: File }
function GuardScene({ a, answer, change, solved }: Pick<Props, 'a' | 'answer' | 'change' | 'solved'>) {
  const { need, have, rule, text, print, error } = guardView(a, answer)
  const labels = [a.size, a.shorter ?? a.size]
  return (
    <Lab title="Dock reader" subtitle="C simulation" icon={<FileDigit aria-hidden size={20} />}>
      <fieldset className="guard-selector">
        <legend className="sr-only">Choose the original file</legend>
        {labels.map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={n === need}
            disabled={solved}
            onClick={() => change(`${n} ${Math.min(have, n)} ${rule}`)}
          >
            {fileText(a.bytes.slice(1, n + 1))}
          </button>
        ))}
      </fieldset>
      <div>
        <p className="strip-hint">
          <span>Length byte</span>
          <span>Letters</span>
        </p>
        <div
          className="file-strip guard-strip"
          style={{ gridTemplateColumns: `repeat(${need + 1}, minmax(0,1fr))` }}
        >
          <span aria-label={`Length byte ${need}`} role="img">
            <b>{need}</b>
          </span>
          {a.bytes.slice(1, 1 + need).map((b, i) => {
            const arrived = i < have
            const label = arrived ? `Letter ${i + 1}, ${text[i]}, byte ${b}` : `Letter ${i + 1} missing`
            return (
              <span key={label} role="img" aria-label={label} data-active={arrived}>
                <b>{arrived ? text[i] : '?'}</b>
                <small>{arrived ? b : '–'}</small>
              </span>
            )
          })}
        </div>
      </div>
      <label className="guard-range">
        <span>Letters received</span>
        <strong aria-hidden>
          {have} of {need}
        </strong>
        <input
          type="range"
          min={0}
          max={need}
          value={have}
          disabled={solved}
          aria-valuetext={`${have} of ${need} letters`}
          onChange={(e) => change(`${need} ${e.target.value} ${rule}`)}
        />
      </label>
      <Listing code={guardCode(a)} fill={rule} />
      <div className="guard-result" aria-live="polite" aria-atomic="true">
        <code>
          have = {have} · need = {need}
        </code>
        {error ? <p>{error}</p> : <strong>{print ? `Prints “${text}”` : 'Holds the name'}</strong>}
      </div>
    </Lab>
  )
}

export function FileScene({ a, answer, solved, change, help, checked }: Props) {
  if (a.question === 'guard') return <GuardScene {...{ a, answer, change, solved }} />
  const [offset, count] = a.question ? [a.offset, a.size] : answer.split(' ').map(Number)
  const { data, short } = readWindow(a.bytes, offset, count)
  const shown = checked || help >= 2 || solved || !a.question
  const rows = data.map(nibble)
  return (
    <Lab title="Byte reader" icon={<FileDigit aria-hidden size={20} />} subtitle="Practice format">
      <div>
        <p className="strip-hint">
          <span>Offset</span>
          <span>Decimal bytes</span>
        </p>
        <div
          className="file-strip"
          style={{ gridTemplateColumns: `repeat(${a.bytes.length}, minmax(0,1fr))` }}
        >
          {a.bytes.map((b, i) => {
            const id = `Offset ${i}, byte ${b}`
            const active = i >= offset && i < offset + count
            const item = (
              <>
                <small>
                  <i className="sr-only">Offset {i},</i>
                  <span aria-hidden>{i}</span>
                </small>
                <b>
                  <i className="sr-only">byte </i>
                  {b}
                </b>
              </>
            )
            return a.question ? (
              <span
                role="img"
                aria-label={id + (active ? ', selected' : '')}
                key={id}
                data-active={active}
              >
                {item}
              </span>
            ) : (
              <button
                type="button"
                key={id}
                aria-pressed={offset === i}
                data-active={active}
                disabled={solved}
                onClick={() => change(`${i} ${count}`)}
              >
                {item}
              </button>
            )
          })}
        </div>
      </div>
      <div className="file-info">
        <div>
          Start <b>{offset}</b>
        </div>
        <div>
          Request <b>{count}</b>
        </div>
        <div>
          Received <b>{shown ? data.length : '?'}</b>
        </div>
      </div>
      <div className="file-preview" aria-live="polite">
        {!shown ? (
          <span>
            {a.question === 'bits'
              ? 'Low four bits · 8 4 2 1'
              : a.question === 'text'
                ? 'Decode the selected range.'
                : 'Count all bytes available from the start offset.'}
          </span>
        ) : (
          <>
            {a.format === 'icon' ? (
              <>
                <div className="tiny-picture" role="img" aria-label={`Rows ${rows.join(' ')}`}>
                  {rows.map((row, i) => {
                    const key = `byte-${i + offset}`
                    return (
                      <div key={key}>
                        <code>{row}</code>
                        {[...row].map((bit, j) => {
                          const pixel = `${key}-${j}`
                          return <i data-on={bit === '1'} key={pixel} />
                        })}
                      </div>
                    )
                  })}
                </div>
                <small>Last four bits per byte</small>
              </>
            ) : a.format === 'numbers' ? (
              <code>{data.join(' ')}</code>
            ) : (
              <>
                <code>“{fileText(data)}”</code>
                <small>ASCII · dots mark nonprinting bytes</small>
              </>
            )}
            {!!short && (
              <p>
                {short} {short === 1 ? 'byte' : 'bytes'} missing from this read
              </p>
            )}
          </>
        )}
      </div>
    </Lab>
  )
}
export function FileInput(props: Props) {
  const { a, answer, change, solved } = props
  if (a.question === 'guard') {
    const { need, have, rule } = guardView(a, answer)
    return (
      <>
        <TextEntry
          label="Print when"
          placeholder="A C condition"
          answer={rule}
          solved={solved}
          starter={fileStart(a).slice(4)}
          info="Use have and need. A nonzero result prints the name."
          change={(v) => change(`${need} ${have} ${v}`)}
        />
        <details className="guard-help">
          <summary>How does the reader work?</summary>
          <p>
            <code>fgetc</code> reads the first byte. This file uses it for <code>need</code>, the number
            of letters promised.
          </p>
          <p>
            <code>fread</code> asks for that many one-byte letters. The number it gets goes into{' '}
            <code>have</code>. Move the slider to interrupt the download.
          </p>
          <p>
            If the condition is true, <code>fwrite</code> sends the letters received to the screen. Use{' '}
            <code>==</code> for a comparison and <code>!=</code> for a difference.
          </p>
        </details>
      </>
    )
  }
  const [offset, count] = answer.split(' ')
  if (a.question)
    return (
      <TextEntry
        {...props}
        characters={32}
        placeholder={
          a.question === 'bits'
            ? 'Separate rows with spaces'
            : a.question === 'text'
              ? 'Enter the letters'
              : 'Enter a number'
        }
        label={
          a.question === 'bits' ? 'Row bits' : a.question === 'text' ? 'Decoded label' : 'Bytes received'
        }
      />
    )
  return (
    <div className="file-controls">
      <label>
        Start offset
        <select disabled={solved} value={offset} onChange={(e) => change(`${e.target.value} ${count}`)}>
          {a.bytes.map((_, i) => {
            const pos = String(i)
            return <option key={pos}>{i}</option>
          })}
        </select>
      </label>
      <label>
        Bytes requested
        <select disabled={solved} value={count} onChange={(e) => change(`${offset} ${e.target.value}`)}>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </label>
    </div>
  )
}
