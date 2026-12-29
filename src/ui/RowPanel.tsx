import { useState } from 'react'
import { PanelsTopLeft, Undo2 } from 'lucide-react'
import { type Row, indexAt, rowLabel, selectedReads, strideReads } from '../engine/row'
import type { PuzzleProps } from './Puzzle'
import { Lab, Strip, TryCase, TextEntry } from './Lab'
import { Listing } from './Workbench'

type Props = PuzzleProps & { a: Row }

function ReadingLoop({
  a,
  answer,
  change,
  solved,
}: Pick<Props, 'answer' | 'change' | 'solved'> & { a: Extract<Row, { mode: 'stride' }> }) {
  const [start, pick] = useState(a.start)
  const { name, values, step } = a
  const n = values.length
  const reads = solved ? strideReads({ ...a, start }) : selectedReads(answer)
  const full = reads.length === n + 1
  const output = reads.map((i) => values[i] ?? 'outside').join(' → ')
  return (
    <Lab
      icon={<PanelsTopLeft size={20} aria-hidden />}
      title="Array inspector"
      subtitle={`${n} elements`}
    >
      {solved && (
        <TryCase
          title="Try another start"
          index={start}
          pick={pick}
          labels={values.map((_, i) => `i = ${i}`)}
        />
      )}
      <Listing
        code={`int ${name}[${n}] = {${values.join(', ')}};\nfor (int i = ${start}; i < ${n}; i += ${step}) {\n  printf("%d ", ${name}[i]);\n}`}
      />
      <div className="strip-group">
        <div className="strip-hint">
          <span>Index</span>
          <span>Boundary →</span>
        </div>
        <Strip
          values={values}
          edge
          append={!solved}
          index={reads.at(-1)}
          changed={reads.filter((i) => i < n)}
          onPick={solved ? undefined : (i) => change([...reads, i].join(' '))}
          locked={full}
        />
      </div>
      {!solved && (
        <div className="probe-tools">
          <span>{full ? 'Undo to change a read' : `Reads chosen · ${reads.length}`}</span>
          <button
            type="button"
            disabled={!reads.length}
            onClick={() => change(reads.slice(0, -1).join(' '))}
          >
            <Undo2 size={16} aria-hidden /> Undo read
          </button>
        </div>
      )}
      <div className="lab-screen row-probe" aria-live="polite" aria-atomic="true">
        {solved
          ? `Indices · ${reads.join(' → ')}\nValues · ${output}\n${reads[reads.length - 1] + step} < ${n} is false`
          : output
            ? `Your values · ${output}`
            : 'Tap a cell or use the arrow keys and Space.'}
      </div>
    </Lab>
  )
}

export function RowScene({ a, answer, change, solved }: Props) {
  const [active, pick] = useState(0)
  if (a.mode === 'stride')
    return <ReadingLoop key={String(solved)} a={a} answer={answer} change={change} solved={solved} />
  const current = a.mode === 'index' ? a.cases[active] : a
  const values = current.values
  const n = values.length
  const { index, error } =
    a.mode === 'pick'
      ? { index: answer === '' ? undefined : Number(answer), error: undefined }
      : indexAt(answer, n, a.cases[active].i)
  const inside = index !== undefined && index >= 0 && index < n
  return (
    <Lab
      icon={<PanelsTopLeft size={20} aria-hidden />}
      title="Array inspector"
      subtitle={`${n} elements`}
    >
      {a.mode === 'index' && <TryCase index={active} pick={pick} labels={a.cases.map(rowLabel)} />}
      <Listing
        code={`int ${a.name}[${n}] = {${values.join(', ')}};\nint value = ${a.name}[?];`}
        fill={answer}
      />
      <div className="strip-group">
        <div className="strip-hint">
          <span>Index</span>
          <span>Boundary →</span>
        </div>
        <Strip
          values={values}
          edge
          index={index}
          onPick={a.mode === 'pick' ? (i) => change(String(i)) : undefined}
          locked={solved}
        />
      </div>
      <div className="lab-screen row-probe" aria-live="polite">
        {error ??
          (index === undefined
            ? 'Select a cell to inspect it.'
            : inside
              ? `${a.name}[${index}] = ${values[index]}`
              : 'Outside storage · no reading')}
      </div>
    </Lab>
  )
}
export function RowInput(props: Props) {
  const { a, answer } = props
  if (a.mode === 'index')
    return (
      <TextEntry
        {...props}
        label={`Index inside ${a.name}[ ]`}
        placeholder="Use n for length"
        starter={a.starter}
        info={`Tested on ${a.cases.length} rows`}
      />
    )
  return (
    <div className="lab-result">
      <span>{a.mode === 'stride' ? 'Your indices' : 'Selected index'}</span>
      <code>{answer.split(' ').join(' → ') || '—'}</code>
    </div>
  )
}
