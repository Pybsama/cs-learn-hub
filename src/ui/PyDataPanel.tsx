import { ListTree, NotebookTabs } from 'lucide-react'
import { useState } from 'react'
import { type PyData, runLedger, runList, ledgerChoices } from '../engine/pyData'
import { Lab, Choices, Strip, TextEntry } from './Lab'
import type { PuzzleProps } from './Puzzle'
import { Listing } from './Workbench'
import { Records } from './Records'

type Props = PuzzleProps & { a: PyData }

function LedgerScene({ a, answer }: { a: Extract<PyData, { mode: 'ledger' }>; answer: string }) {
  const [selection, select] = useState(a.rows.length - 1)
  const result = runLedger(a, answer)
  const index = Math.min(result.frames.length - 1, selection)
  const frame = result.frames[index]
  return (
    <Lab title="Python tally" subtitle="Simulation" icon={<NotebookTabs size={19} aria-hidden />}>
      <Records
        caption="log · Choose a row to pause there"
        rows={a.rows}
        columns={a.columns}
        highlight={[index]}
        pick={select}
        through={result.frames.length - 1}
      />
      <Listing
        code={result.code}
        highlight={result.error && index === result.frames.length - 1 ? 3 : 4}
      />
      <div className="ledger-readout" aria-live="polite">
        <div className="lab-screen">d = {JSON.stringify(Object.fromEntries(frame.dict))}</div>
        Row {index + 1} · {frame.note}
      </div>
    </Lab>
  )
}
export function PyDataScene({ a, answer, solved, checked, help }: Props) {
  if (a.mode === 'ledger') return <LedgerScene a={a} answer={answer} />
  const edit = a.mode === 'slice'
  const show = edit || solved || checked || help >= 2
  const result = runList(a, edit ? answer : a.starter)
  return (
    <Lab
      title="Python list"
      subtitle="Simulation"
      icon={<ListTree size={20} aria-hidden />}
      theme="iris"
    >
      <Listing code={result.code} />
      <div>
        <div className="strip-hint">items · list positions</div>
        <Strip values={a.values} changed={show ? result.indices : []} />
      </div>
      {!edit && (
        <Records columns={['Key', 'Value']} caption="d · dictionary" rows={Object.entries(a.prices)} />
      )}
      {show ? (
        <div className="lab-screen" aria-live="polite">
          {result.error ??
            (result.indices.length
              ? `Positions ${result.indices.join(' → ')}\nPrints ${result.output}`
              : 'Empty slice · nothing prints')}
        </div>
      ) : (
        <p className="trace-predict">
          Predict the printout first. A guided step also reveals the route.
        </p>
      )}
    </Lab>
  )
}
export function PyDataInput(props: Props) {
  const { a, answer, solved, change } = props
  if (a.mode === 'lookup')
    return (
      <TextEntry {...props} label="Printed values in order" placeholder="Separate numbers with spaces" />
    )
  if (a.mode === 'slice')
    return (
      <TextEntry
        {...props}
        label="Slice inside items[ ]"
        placeholder="start:stop"
        info="Optional third part sets the step."
        starter={a.starter}
        characters={24}
      />
    )
  const codes = answer.split(' ')
  return (
    <>
      {ledgerChoices(a).map(({ options, codes: entries, label }, i) => (
        <Choices
          key={label}
          options={options}
          label={label}
          value={options[entries.indexOf(codes[i])]}
          disabled={solved}
          onPick={(option) =>
            change(codes.map((old, j) => (i === j ? entries[options.indexOf(option)] : old)).join(' '))
          }
        />
      ))}
      <div className="lab-result">
        <span>Final tally</span>
        <code>
          {[...runLedger(a, answer).totals].map((pair) => pair.join(' ')).join(' · ') || 'Empty'}
        </code>
      </div>
    </>
  )
}
