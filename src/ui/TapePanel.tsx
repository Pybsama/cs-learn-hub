import { useState } from 'react'
import { CaseUpper, RotateCcw } from 'lucide-react'
import { type Tape, readTape, palette, glyph } from '../engine/tape'
import type { PuzzleProps } from './Puzzle'
import { Lab, Strip, TextEntry } from './Lab'

type Props = PuzzleProps & { a: Tape }

export function TapeScene({ a, answer, solved, change, checked, help }: Props) {
  const [index, pick] = useState(0)
  const repair = a.mode === 'repair'
  const bytes = repair ? answer : a.bytes
  const result = readTape(bytes)
  const reveal = repair || checked || help >= 2 || solved
  return (
    <Lab
      icon={<CaseUpper size={22} aria-hidden />}
      title="String reader"
      subtitle={`${bytes.length} ASCII bytes`}
      theme="iris"
    >
      <div className="strip-group">
        <div className="strip-hint">
          <span>Index</span>
          <span>char label[{bytes.length}]</span>
        </div>
        <Strip values={[...bytes]} bytes index={index} onPick={pick} />
        <div className="strip-hint byte-caption">
          <span>Decimal byte values</span>
        </div>
      </div>
      {repair ? (
        <div className="byte-tools">
          <div className="strip-hint">
            Write at index {index}
            <button
              type="button"
              disabled={solved || answer === a.bytes}
              onClick={() => change(a.bytes)}
            >
              <RotateCcw size={15} aria-hidden /> Restore
            </button>
          </div>
          <div className="byte-choices">
            {palette(a).map((ch) => (
              <button
                type="button"
                key={ch}
                disabled={solved}
                aria-label={ch === '_' ? 'Write null byte \\0' : `Write ${ch}`}
                aria-pressed={ch === bytes[index]}
                onClick={() => change(answer.slice(0, index) + ch + answer.slice(index + 1))}
              >
                {glyph(ch)}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <p className="byte-detail" aria-live="polite">
          Index {index} holds{' '}
          {bytes[index] === '_'
            ? 'a null byte, value 0.'
            : `the character ${bytes[index]}, value ${bytes.charCodeAt(index)}.`}
        </p>
      )}
      <div className="lab-screen tape-result" aria-live="polite">
        {!reveal
          ? 'Select a cell to inspect its byte.'
          : result.terminated
            ? `Reads “${result.display}” · length ${result.length}`
            : 'Stopped at the edge. Missing null byte.'}
      </div>
    </Lab>
  )
}
export function TapeInput(props: Props) {
  const { a } = props
  if (a.mode === 'read')
    return (
      <TextEntry
        {...props}
        label={
          a.question === 'word'
            ? 'Visible characters'
            : a.question === 'length'
              ? 'String length'
              : 'Extra letters'
        }
        characters={12}
        placeholder={a.question === 'word' ? 'Type the tag' : 'Enter a number'}
      />
    )
  return (
    <div className="lab-result">
      <span>Target label</span>
      <code>{a.target ? `“${a.target}”` : 'Empty'}</code>
    </div>
  )
}
