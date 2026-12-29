import { Route } from 'lucide-react'
import { type Pipeline, stages, stageName, requestParts, trail } from '../engine/pipeline'
import { Lab, Choices, TextEntry } from './Lab'
import type { PuzzleProps } from './Puzzle'
import { Switches } from './Switches'
import { Records } from './Records'
import './pipeline.css'

type Props = PuzzleProps & { a: Pipeline }
export function PipelineScene({ a, answer, change, solved, help, checked }: Props) {
  const request = a.mode === 'forecast' ? a.initial : answer
  const { bits, n, stage, value } = requestParts(request)
  const { actual, expected } = trail(a, request)
  const choose = a.mode === 'diagnose' || a.mode === 'expose'
  const show = a.mode !== 'forecast' || checked || solved || help >= 2
  return (
    <Lab
      title="Follow the data"
      subtitle="One test run"
      theme="iris"
      icon={<Route aria-hidden size={20} />}
    >
      <Records
        caption="Before each test"
        columns={['Index', 'Place', a.unit]}
        rows={a.labels.map((name, i) => [i, name, a.stock[i]])}
      />
      <p className="flow-request">
        POST · code <b>{bits}</b> · {a.limit ? 'add' : 'take'} <b>{n}</b>
      </p>
      <div className="flow-log">
        {stages.map((key, i) => {
          const reading = show ? actual[key] : '?'
          const cells = (
            <>
              <small>{i + 1}</small>
              <b>{stageName[key]}</b>
              <code>
                <i className="sr-only">Observed </i>
                {reading}
              </code>
              {solved && expected[key] !== actual[key] && <span>Expected {expected[key]}</span>}
            </>
          )
          return choose ? (
            <button
              type="button"
              key={key}
              className="flow-stage"
              aria-pressed={key === stage}
              disabled={solved}
              onClick={() => change(`${bits} ${n} ${key} ${value}`)}
            >
              {cells}
            </button>
          ) : (
            <div className="flow-stage" key={key}>
              {cells}
            </div>
          )
        })}
      </div>
      <p className="page-action">
        {a.limit
          ? `Accept up to a total of ${a.limit} per place.`
          : 'Accept when there are enough left.'}{' '}
        A refusal leaves the count alone. A correct page shows the stored count after the request.
      </p>
    </Lab>
  )
}
export function PipelineInput(props: Props) {
  const { a, answer, solved, change } = props
  if (a.mode === 'forecast')
    return (
      <TextEntry
        {...props}
        label="Six values in order"
        placeholder="Use Yes or No at step 3"
        info="Separate values with spaces."
      />
    )
  const { bits, n, stage, value } = requestParts(answer)
  const update = (code: string, qty: number) =>
    change(`${code} ${qty}${a.mode === 'reach' ? '' : ` ${stage} ${value}`}`)
  const selected = stages.find((s) => stage === s)
  return (
    <>
      {a.mode !== 'diagnose' && (
        <div className="flow-controls">
          <Switches
            bits={bits}
            start={a.initial.split(' ')[0]}
            total={false}
            change={(b) => update(b, n)}
            locked={solved}
          />
          <Choices
            label={a.limit ? 'Amount to add' : 'Amount to take'}
            options={['1', '2', '3', '4']}
            value={String(n)}
            onPick={(q) => update(bits, Number(q))}
            disabled={solved}
          />
        </div>
      )}
      {a.mode !== 'reach' && (
        <>
          <div className="lab-result">
            First wrong stage<b>{selected ? stageName[selected] : 'Pick a trace row'}</b>
          </div>
          <TextEntry
            {...props}
            label="Expected value"
            characters={16}
            placeholder={selected === 'allow' ? 'Yes or No' : 'Value at this stage'}
            answer={value}
            info="Use a number, or Yes or No for the decision."
            change={(v) => change(`${bits} ${n} ${stage} ${v}`)}
          />
        </>
      )}
    </>
  )
}
