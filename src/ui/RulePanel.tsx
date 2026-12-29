import { useState } from 'react'
import { compare, levels, meanings, parts, type Rule, stepsOf, symbols } from '../engine/rules'
import type { PuzzleProps } from './Puzzle'
import './rules.css'

type Props = PuzzleProps & { rule: Rule }

function Bridge({ level, raised }: { level: number; raised: boolean }) {
  const water = 83 - level * 4
  return (
    <svg aria-hidden="true" className="drawbridge" viewBox="0 0 192 98" shapeRendering="crispEdges">
      <title>Drawbridge at the chosen tide level</title>
      <rect width="192" height="98" fill="#8473cd" />
      <path d="M0 28h192v35H0" fill="#db8cbe" />
      <path d="M0 44h192v21H0" fill="#ffbd92" />
      <path d="M9 16h10v-3h19v3h9v4H9zM133 25h17v-3h20v3h7v4h-44z" fill="#fcd3e0" />
      <circle cx="119" cy="41" r="14" fill="#ffed96" />
      <path
        fill="#524c90"
        d="M0 41h5v-7h12v19h5V43h10v8h7V34h11v23h6V45h6v10h26v4h48V36h13v16h16V31h7v10h6v6h14v29H0z"
      />
      <path fill="#ffc46a" d="M8 38h4v3H8zM42 38h3v3h-3zM142 40h3v5h-3zM167 35h3v3h-3z" />
      <rect width="192" y={water} height={98 - water} fill="#3f81b4" />
      <rect width="192" y={water} height="2" fill="#a8eee7" />
      <path d={`M11 ${water + 6}h12m28 4h8m46 -4h18m21 5h8m13 -7h13`} stroke="#91d4ea" strokeWidth={2} />
      <path fill="#292e5e" d="M0 42h45v46H34V51H0zM192 42h-45v46h11V51h34z" />
      <path fill="#d76064" d="M0 41h45v5H0zM147 41h45v5h-45z" />
      {[false, true].map((right) => (
        <g key={String(right)} transform={right ? 'translate(192 0) scale(-1 1)' : ''}>
          <g transform={raised ? 'rotate(-37 43 44)' : ''}>
            <path fill="#252d58" d="M42 40h54v9H42z" />
            <path fill="#ff965b" d="M42 40h54v6H42z" />
            <path
              d="M43 40V33h52v7M52 33v7M61 33v7M70 33v7M79 33v7M88 33v7"
              fill="none"
              stroke="#2e2b59"
              strokeWidth={2}
            />
          </g>
          <rect x="39" y="40" width="8" height="8" fill="#2c264d" />
          <rect x="41" y="42" width="4" height="4" fill="#ffde7e" />
        </g>
      ))}
    </svg>
  )
}

export function RuleScene({ rule: a, answer, solved, help, checked }: Props) {
  const [level, setLevel] = useState(a.initial)
  const design = a.mode === 'design'
  const { op, num } = parts(answer) ?? { op: a.op, num: a.cutoff }
  const yes = compare(level, op, num)
  return (
    <div className="scene rule-panel">
      <div className="rule-body">
        {design ? (
          <>
            {a.input === 'tide' ? (
              <Bridge level={level} raised={yes} />
            ) : (
              <div className="level-meter" aria-hidden>
                {levels.slice(1).map((n) => (
                  <i key={n} data-on={level >= n} />
                ))}
              </div>
            )}
            <label className="range-title" htmlFor="test-level">
              Test {a.input} <strong>{level}</strong>
            </label>
            <input
              type="range"
              id="test-level"
              min="0"
              max="8"
              value={level}
              onChange={(e) => setLevel(Number(e.target.value))}
            />
            <div className="range-ends">
              <span>0</span>
              <span>8</span>
            </div>
            <p className="machine-answer" aria-live="polite">
              {level} {op} {num} is {yes ? 'true' : 'false'}
              <strong>{yes ? a.yes : a.no}</strong>
            </p>
          </>
        ) : (
          <>
            <p>
              Start with{' '}
              <strong>
                {a.input} = {a.initial}
              </strong>
            </p>
            <div className="sequence-rules">
              <p>For each round</p>
              <p>1. Update {a.input}</p>
              <p>
                2. If {a.input} {a.op} {a.cutoff}
              </p>
              <b>{a.yes}</b>
              <p>Otherwise</p>
              <b>{a.no}</b>
            </div>
            <p>
              {meanings[symbols.indexOf(a.op)]} {a.cutoff} triggers the action.
            </p>
            {(solved || checked || help > 1) && (
              <div className="level-trace">
                {stepsOf(a).map((s, i) => {
                  const round = i + 1
                  return (
                    <span key={round}>
                      Round {round} <b>{s.value}</b>
                    </span>
                  )
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

export function RuleInput({ rule: a, change, solved, answer }: Props) {
  if (a.mode === 'trace')
    return (
      <div className="rounds">
        {a.changes.map((step, i) => {
          const number = i + 1,
            selected = answer[i] === '1'
          return (
            <button
              type="button"
              disabled={solved}
              key={number}
              aria-pressed={selected}
              onClick={() => change(answer.slice(0, i) + (selected ? '0' : '1') + answer.slice(i + 1))}
            >
              <span>Round {number}</span>
              <b>
                <i className="sr-only">{step >= 0 ? 'add ' : 'subtract '}</i>
                <i aria-hidden style={{ fontStyle: 'normal' }}>
                  {step > 0 ? '+' : step < 0 ? '−' : ''}
                </i>
                {Math.abs(step)}
              </b>
              <span>{selected ? a.yes : a.no}</span>
            </button>
          )
        })}
      </div>
    )
  const { op, num } = parts(answer) ?? { op: '==', num: 0 }
  return (
    <div className="rule-form">
      <strong>If {a.input} is</strong>
      <div>
        <select
          aria-label="Comparison"
          value={op}
          disabled={solved}
          onChange={(e) => change(`${e.target.value} ${num}`)}
        >
          {symbols.map((value, i) => (
            <option key={value} value={value}>
              {value} ({meanings[i]})
            </option>
          ))}
        </select>
        <select
          aria-label="Threshold"
          disabled={solved}
          value={num}
          onChange={(e) => change(`${op} ${e.target.value}`)}
        >
          {levels.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </div>
      <p>
        Then <b>{a.yes}</b>
      </p>
      <p>
        Otherwise <b>{a.no}</b>
      </p>
    </div>
  )
}
