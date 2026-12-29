import { useRef, useState } from 'react'
import { Share2 } from 'lucide-react'
import { type Shared, sharedCode, sharedTrace, failedRow } from '../engine/shared'
import type { PuzzleProps } from './Puzzle'
import { Lab, Strip, TryCase, TextEntry } from './Lab'
import { Trace } from './Workbench'

type Props = PuzzleProps & { a: Shared }
export function SharedScene({ a, answer, checked, help, solved, task }: Props) {
  const [which, pick] = useState(0)
  const select = useRef<HTMLSelectElement>(null)
  const fix = a.mode === 'fix'
  const failure = fix && checked && !solved ? failedRow(a, answer) : undefined
  const model = sharedTrace(a, which, answer)
  const { values, source } = sharedCode(a, which)
  return (
    <Lab icon={<Share2 size={20} aria-hidden />} title="Shared array" subtitle="C simulation">
      {fix && (
        <TryCase
          index={which}
          pick={pick}
          selectRef={select}
          labels={a.cases.map((c) => `n = ${c.values.length}`)}
        />
      )}
      {fix && failure && failure.index !== which && (
        <button
          className="range-difference"
          type="button"
          onClick={() => {
            pick(failure.index)
            select.current?.focus()
          }}
        >
          Inspect n = {a.cases[failure.index].values.length}
        </button>
      )}
      <Trace
        key={JSON.stringify([which, fix ? answer : ''])}
        show={
          fix || (task.role !== 'review' && task.role !== 'challenge') || checked || solved || help > 1
        }
        code={source}
        trace={model}
        label="On return"
        fill={fix ? answer : undefined}
        extra={(step) => {
          const data = model.rows[step]
          const changed = data.flatMap((v, i) => (v === values[i] ? [] : [i]))
          return (
            <div className="shared-display" aria-live="polite">
              <div className="strip-hint">
                <span>Caller’s row</span>
                <span>{changed.length ? `Changed at ${changed.join(', ')}` : 'Unchanged'}</span>
              </div>
              <Strip values={data} changed={changed} />
              {fix && a.paired && (
                <p className="pair-key">
                  {values
                    .flatMap((_, i) =>
                      i % 2
                        ? []
                        : [
                            i + 1 < values.length
                              ? `Index ${i} counts visits to stop ${values[i + 1]}.`
                              : `Index ${i} has no partner.`,
                          ],
                    )
                    .join(' ')}
                </p>
              )}
            </div>
          )
        }}
      />
    </Lab>
  )
}
export function SharedInput(props: Props) {
  return props.a.mode === 'predict' ? (
    <TextEntry
      {...props}
      label={`Row, then score (${props.a.values.length + 1} numbers)`}
      placeholder="Separate with spaces"
    />
  ) : (
    <TextEntry
      {...props}
      label="Keep looping while…"
      placeholder="Use i and n"
      starter={props.a.starter}
      info={`Checks lengths ${props.a.cases
        .map((c) => c.values.length)
        .sort((a, b) => a - b)
        .join(', ')}`}
    />
  )
}
