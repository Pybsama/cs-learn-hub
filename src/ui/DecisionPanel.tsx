import { Band } from './Band'
import { GitFork, Undo2 } from 'lucide-react'
import { useState } from 'react'
import {
  type Decision,
  type Point,
  decisions,
  firstDifference,
  pointLabel,
  readPoint,
  traceDecision,
} from '../engine/decision'
import { Lab, Choices } from './Lab'
import type { PuzzleProps } from './Puzzle'
import './decision.css'

type Props = PuzzleProps & { a: Decision }
function Sliders({
  names,
  values,
  onChange,
  disabled = false,
  min = 0,
}: {
  names: string[]
  values: number[]
  onChange: (idx: number, v: number) => void
  disabled?: boolean
  min?: number
}) {
  return (
    <div className="feature-sliders">
      {names.map((name, i) => (
        <label key={name}>
          {name}
          <b>{values[i]}</b>
          <input
            type="range"
            min={min}
            max={6}
            aria-label={name}
            value={values[i]}
            onChange={(e) => onChange(i, Number(e.target.value))}
            disabled={disabled}
          />
        </label>
      ))}
    </div>
  )
}

function Diagram({ a, rule, path }: { a: Decision; rule: string; path: string }) {
  const {
    order: [x, y],
    cuts,
  } = decisions(rule)
  const question = (i: number) => `${a.features[i]} ≥ ${cuts[i]}?`
  const [yes, no, last] = [a.leaves[x], a.leaves[y], a.leaves[2]]
  return (
    <div className="branch-diagram">
      <span className="sr-only">
        First test. Is {a.features[x]} at least {cuts[x]}? Yes gives {yes}. If no, test whether{' '}
        {a.features[y]} is at least {cuts[y]}. Yes gives {no}, and no gives {last}.
      </span>
      <div className="branch-chart" aria-hidden>
        <div className="tree-question" data-trail>
          {question(x)}
        </div>
        <div className="tree-choices">
          <div className="branch-side" data-trail={path === 'Y'}>
            <span>Yes</span>
            <b>{yes}</b>
          </div>
          <div className="branch-side" data-trail={path.startsWith('N')}>
            <span>No</span>
            <div className="tree-question" data-trail={path.startsWith('N')}>
              {question(y)}
            </div>
            <div className="tree-choices">
              <div className="branch-side" data-trail={path === 'NY'}>
                <span>Yes</span>
                <b>{no}</b>
              </div>
              <div className="branch-side" data-trail={path === 'NN'}>
                <span>No</span>
                <b>{last}</b>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
function describePath(a: Decision, rule: string, path: string) {
  const {
    order: [x, y],
  } = decisions(rule)
  if (!path) return 'Start at the top question.'
  return `${a.features[x]} → ${path === 'Y' ? `Yes → ${a.leaves[x]}` : `No → ${a.features[y]}${path === 'N' ? '?' : path === 'NY' ? ` → Yes → ${a.leaves[y]}` : ` → No → ${a.leaves[2]}`}`}`
}
const replace = (values: number[], i: number, v: number) =>
  values.map((value, j) => (i === j ? v : value)).join(' ')
export function DecisionScene({ a, answer, solved, checked, help }: Props) {
  const [probe, select] = useState<Point>(a.probe)
  const editing = a.mode === 'repair'
  const predicting = a.mode === 'predict'
  const point = editing || predicting ? probe : readPoint(answer)
  const rule = editing ? answer : a.rule
  const path = predicting ? answer : traceDecision(a, rule, point).path
  const other = a.mode === 'contrast' ? traceDecision(a, a.second, point).path : ''
  const diff = editing && checked ? firstDifference(a, answer) : undefined
  return (
    <Lab
      title="Decision tree"
      subtitle="Handmade rules"
      theme="iris"
      icon={<GitFork size={20} aria-hidden />}
    >
      {editing ? (
        <Sliders
          names={a.features}
          values={point}
          onChange={(i, v) => select(readPoint(replace(point, i, v)))}
        />
      ) : (
        <div className="decision-values">{pointLabel(a, point)}</div>
      )}
      <div>
        {a.mode === 'contrast' && <div className="tree-name">Tree A</div>}
        <Diagram a={a} rule={rule} path={path} />
        <div className="decision-path" aria-live="polite">
          {predicting && 'Your path · '}
          {describePath(a, rule, path)}
        </div>
      </div>
      {predicting && (checked || solved || help > 1) && (
        <div className="decision-path">
          Computed path · {describePath(a, rule, traceDecision(a, rule, point).path)}
        </div>
      )}
      {a.mode === 'contrast' && (
        <div>
          <div className="tree-name">Tree B</div>
          <Diagram a={a} rule={a.second} path={other} />
          <div className="decision-path" aria-live="polite">
            {describePath(a, a.second, other)}
          </div>
        </div>
      )}
      {a.music && (
        <Band
          key={traceDecision(a, rule, point).outcome}
          sound={traceDecision(a, rule, point).outcome}
        />
      )}
      {diff && (
        <button type="button" className="example-case" onClick={() => select(diff.point)}>
          Inspect {pointLabel(a, diff.point)}
        </button>
      )}
    </Lab>
  )
}
export function DecisionInput({ a, answer, solved, change }: Props) {
  if (a.mode === 'predict') {
    const { order, cuts } = decisions(a.rule)
    const k = order[answer.length]
    return (
      <div className="sql-status">
        {answer === '' || answer === 'N' ? (
          <Choices
            label={`Is ${a.features[k]} at least ${cuts[k]}?`}
            value=""
            options={['Yes', 'No']}
            disabled={solved}
            onPick={(v) => change(answer + v.charAt(0))}
          />
        ) : (
          <b>End of this path</b>
        )}
        <button
          className="bare"
          type="button"
          disabled={solved || !answer}
          onClick={() => change(answer.slice(0, -1))}
        >
          <Undo2 size={17} aria-hidden />
          Undo branch
        </button>
      </div>
    )
  }
  if (a.mode === 'repair') {
    const values = answer.split(' ').map(Number)
    const enabled = [1, 2].filter((i) => !a.fields || a.fields.includes(i))
    return (
      <>
        {(!a.fields || a.fields.includes(0)) && (
          <Choices
            label="Ask about this first"
            value={a.features[values[0]]}
            options={a.features}
            disabled={solved}
            onPick={(name) => change(replace(values, 0, a.features.indexOf(name)))}
          />
        )}
        {enabled.length > 0 && (
          <Sliders
            names={enabled.map((i) => `${a.features[i - 1]} cutoff`)}
            values={enabled.map((i) => values[i])}
            onChange={(i, v) => change(replace(values, enabled[i], v))}
            min={1}
            disabled={solved}
          />
        )}
        <p className="input-target">Try your tree on the diagram. The check tests all 49 input pairs.</p>
      </>
    )
  }
  const point = readPoint(answer)
  return (
    <>
      <Sliders
        names={a.features}
        values={point}
        disabled={solved}
        onChange={(i, v) => change(replace(point, i, v))}
      />
      <div className="lab-result" aria-live="polite">
        <span>
          {a.mode === 'contrast'
            ? 'A and B'
            : a.total !== undefined
              ? `Total ${point[0] + point[1]}`
              : 'Decision'}
        </span>
        <code>
          {traceDecision(a, a.rule, point).outcome}
          {a.mode === 'contrast' && ` / ${traceDecision(a, a.second, point).outcome}`}
        </code>
      </div>
    </>
  )
}
