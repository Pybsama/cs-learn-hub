import { useCourse } from './Course'
import { Glyph } from '../art/Glyph'
import { useState } from 'react'
import {
  alphabet,
  asNumbers,
  asWord,
  codeInstructions,
  postcard,
  startDrawing,
  draw,
  stepDrawing,
} from '../engine/postcard'
import { PixelButtons, Pixels } from '../ui/Puzzle'

const start = '0101011111111110111000100'

export function pictureUrl(bits: string) {
  const pixels = [...bits].flatMap((b, i) =>
    b === '1'
      ? [
          `<rect fill="#ffda80" x="${12 + (i % 5) * 20}" y="${12 + Math.floor(i / 5) * 20}" width="16" height="16" rx="2"/>`,
        ]
      : [],
  )
  const data = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="600" height="600"><rect width="120" height="120" fill="#1a2146"/>${pixels.join('')}</svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(data)}`
}

export function Postcard({ value, onEdit }: { value?: string; onEdit: (bits: string) => void }) {
  const { resume } = useCourse()
  const bits = value && /^[01]{25}$/.test(value) ? value : start
  const [input, setInput] = useState(() => asWord(bits))
  const [history, setHistory] = useState(() => ({ ...startDrawing(bits), value }))
  const [error, setError] = useState('')
  // A replacement or clear from another tab invalidates the code and the local undo stack.
  if (history.value !== value) {
    setHistory({ ...startDrawing(bits), value })
    setInput(asWord(bits))
    setError('')
  }
  function show(drawing: ReturnType<typeof startDrawing>) {
    const next = drawing.pictures[drawing.at]
    setError('')
    setInput(asWord(next))
    if (next === bits) return
    setHistory({ ...drawing, value: next })
    onEdit(next)
  }
  const edit = (next: string) => show(draw(history, next))
  return (
    <article className="page postcard">
      <a className="back" href={resume}>
        <Glyph name="ArrowLeft" size={18} />
        Back to learning
      </a>
      <h1>Pixel postcard</h1>
      <p className="lead">
        Can you send a picture in five characters? Draw on the grid or try a word like LIGHT. Watch how
        each row changes its number and letter.
      </p>
      <div className="lab">
        <div className="editor">
          <div className="draw-header">
            <h2>Draw a picture</h2>
            <div className="draw-actions">
              <button
                type="button"
                className="bare"
                disabled={history.at === 0}
                onClick={() => show(stepDrawing(history, -1))}
              >
                <Glyph name="Undo2" size={17} />
                Undo
              </button>
              <button
                type="button"
                className="bare"
                disabled={history.at === history.pictures.length - 1}
                onClick={() => show(stepDrawing(history, 1))}
              >
                <Glyph name="Redo2" size={17} /> Redo
              </button>
            </div>
          </div>
          <PixelButtons width={5} answer={bits} change={edit} locked={false} alphabet={alphabet} />
          <div className="actions">
            <button type="button" className="secondary" onClick={() => edit('0'.repeat(25))}>
              Clear grid
            </button>
            <button
              type="button"
              className="secondary"
              onClick={() => edit([...bits].map((b) => (b === '1' ? '0' : '1')).join(''))}
            >
              Invert
            </button>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              try {
                edit(postcard(input))
              } catch {
                setError(codeInstructions)
              }
            }}
          >
            <label htmlFor="postcard-code">Five characters</label>
            <div className="actions">
              <input
                value={input}
                id="postcard-code"
                spellCheck={false}
                autoComplete="off"
                aria-invalid={!!error}
                aria-describedby={error ? 'postcard-error' : undefined}
                onChange={(e) => {
                  setInput(e.target.value)
                  setError('')
                }}
              />
              <button className="primary" type="submit">
                Draw code
              </button>
            </div>
            {error && (
              <p className="notice note" role="alert" id="postcard-error">
                {error}
              </p>
            )}
          </form>
        </div>
        <div className="postcard-output">
          <h2>Your postcard</h2>
          <div aria-hidden>
            <Pixels pattern={bits} width={5} />
          </div>
          <div aria-live="polite" className="conversion">
            {asNumbers(bits).map((n, i) => {
              const row = i + 1
              return (
                <p key={row}>
                  <span>Row {row}</span>
                  <code>{bits.slice(i * 5, i * 5 + 5)}</code>
                  <b>{n}</b>
                  <strong>{alphabet[n]}</strong>
                </p>
              )
            })}
          </div>
          <a href={pictureUrl(bits)} download={`${asWord(bits)}.svg`} className="secondary">
            <Glyph name="Download" size={18} />
            Save picture
          </a>
        </div>
      </div>
      <details className="note legend">
        <summary>Why five characters?</summary>
        <p>
          Each row has five switches worth 16, 8, 4, 2 and 1. That gives 32 patterns. Number them from 0
          to 31 and give each one a symbol. The row 00101 adds up to 5, so it gets F. Use this same table
          to read someone else’s postcard.
        </p>
        <div className="key-list">
          {[...alphabet].map((char, i) => (
            <div key={char}>
              {i} <b>{char}</b>
            </div>
          ))}
        </div>
      </details>
      <a className="secondary" href="#/patterns">
        Draw with code
      </a>
    </article>
  )
}
