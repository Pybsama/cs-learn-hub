import { ScatterChart } from 'lucide-react'
import { useState } from 'react'
import { type Neighbor, forecast, guidePath, letter, mistakes } from '../engine/neighbor'
import { Lab, Choices, TryCase } from './Lab'
import { Records } from './Records'
import type { PuzzleProps } from './Puzzle'
import './neighbor.css'

type Props = PuzzleProps & { a: Neighbor }
const ticks = [0, 1, 2, 3, 4, 5, 6]
const x = (n: number) => 47 + 42 * n
const y = (n: number) => 269 - 39 * n
function MapPlot({
  a,
  index,
  answer,
  show,
}: {
  a: Neighbor
  index: number
  answer: string
  show: boolean
}) {
  const [u, v] = a.queries[index]
  const { examples, voters } = forecast(a, answer, index)
  const text = examples
    .map((e) => `${e.letter} at (${e.x}, ${e.y}), ${a.labels[e.label]}${e.active ? '' : ', unused'}`)
    .join('. ')
  return (
    <svg
      className="map-plot"
      viewBox="0 0 330 326"
      role="img"
      aria-label={`${a.axes.join(' by ')}. Case ${index + 1} at (${u}, ${v}). ${text}.`}
    >
      {ticks.map((i) => (
        <g key={i}>
          <path stroke="#546183" strokeWidth="1" d={`M${x(i)} 35V277 M39 ${y(i)}H306`} />
          <text x={x(i)} y="301">
            {i}
          </text>
          <text x="19" y={y(i) + 5}>
            {i}
          </text>
        </g>
      ))}
      <text x="168" y="16">
        {a.axes[1]} ↑
      </text>
      <text x="168" y="322">
        {a.axes[0]} →
      </text>
      {show &&
        voters.map((e) => (
          <polyline
            key={e.letter}
            points={guidePath(u, v, e, examples)
              .map(([i, j]) => `${x(i)},${y(j)}`)
              .join(' ')}
            stroke="#f6df93"
            strokeWidth={3}
            fill="none"
            strokeDasharray="5 4"
          />
        ))}
      {examples.map((e) => (
        <g
          key={e.letter}
          transform={`translate(${x(e.x)} ${y(e.y)})`}
          data-active={e.active}
          data-voter={show && voters.includes(e)}
          className="map-dot"
        >
          {e.label === 0 ? (
            <circle r="14" fill="#82efda" />
          ) : (
            <rect x="-13" y="-13" width="26" height="26" rx="4" fill="#ffad9c" />
          )}
          <text y="5">{e.letter}</text>
        </g>
      ))}
      <g transform={`translate(${x(u)} ${y(v)})`} className="map-query">
        <path d="M0 -18 L18 0 L0 18 L-18 0Z" fill="#ffda73" />
        <text y="5">?</text>
      </g>
    </svg>
  )
}
export function NeighborScene({ a, answer, solved, help, checked }: Props) {
  const [index, select] = useState(0)
  const [u, v, actual] = a.queries[index]
  const { vote, voters, examples } = forecast(a, answer, index)
  const show = a.mode === 'train' || solved || checked || help > 1
  return (
    <Lab
      title="Neighbour map"
      subtitle={a.k === 1 ? 'One voter' : 'Three voters'}
      icon={<ScatterChart size={20} aria-hidden />}
    >
      {a.queries.length > 1 ? (
        <TryCase
          title="Inspect case"
          index={index}
          pick={select}
          labels={a.queries.map(([x, y], i) => `${i + 1} · (${x}, ${y})`)}
        />
      ) : (
        <div className="decision-values">
          New case · ({u}, {v})
        </div>
      )}
      <div className="map-figure">
        <div className="map-key">
          <span>● {a.labels[0]}</span>
          <span>■ {a.labels[1]}</span>
          <span>◆ Case</span>
        </div>
        <MapPlot a={a} index={index} answer={answer} show={show} />
      </div>
      {show ? (
        <div className="map-vote" aria-live="polite">
          <p>
            {voters
              .map((e) => `${e.letter} · ${e.distance} ${e.distance === 1 ? 'step' : 'steps'}`)
              .join('  /  ')}
          </p>
          <div>
            <b>Predicts {a.labels[vote]}</b>
            <span>Recorded {a.labels[actual]}</span>
          </div>
        </div>
      ) : (
        <p className="sql-note">
          {a.mode === 'vote'
            ? 'Predict before revealing the recorded label.'
            : `Recorded ${a.labels[actual]}. Find the predicted label.`}
        </p>
      )}
      <details className="sql-data">
        <summary>Read map as a table</summary>
        <Records
          caption={`Case ${index + 1} at (${u}, ${v})`}
          columns={['Key', ...a.axes, 'Label', ...(show ? ['Steps'] : [])]}
          rows={examples.map((e) => [
            e.letter,
            e.x,
            e.y,
            a.labels[e.label],
            ...(show ? [e.active ? e.distance : 'Off'] : []),
          ])}
        />
      </details>
    </Lab>
  )
}
const toggle = (s: string, v: string) => (s.includes(v) ? s.replace(v, '') : s + v)
export function NeighborInput({ a, answer, change, solved }: Props) {
  const [picked, guess] = answer.split(':')
  const train = a.mode === 'train'
  const errors = mistakes(a, answer)
  const update = (id: string) => change(toggle(picked, id) + (a.mode === 'vote' ? `:${guess}` : ''))
  return (
    <>
      <p className="input-target">
        Count grid steps across and up or down. Ties go to the earlier letter. Each voter has one vote.
      </p>
      <fieldset className="lab-pick" disabled={solved}>
        <legend>
          {train
            ? `Add up to ${a.limit} · dashed on the map`
            : a.mode === 'vote'
              ? `Choose ${a.k === 1 ? 'the nearest' : 'three nearest'}`
              : 'Which cases are wrong?'}
        </legend>
        <div className="lab-buttons">
          {a.mode === 'audit'
            ? a.queries.map(([x, y, label], i) => {
                const n = String(i + 1)
                return (
                  <button
                    type="button"
                    key={n}
                    onClick={() => update(n)}
                    aria-pressed={answer.includes(n)}
                  >
                    Case {n} · ({x}, {y}) · {a.labels[label]}
                  </button>
                )
              })
            : a.data.map(([x, y, label], i) => {
                if (train && i < a.fixed) return null
                const id = letter(i)
                const active = picked.includes(id)
                return (
                  <button
                    type="button"
                    key={id}
                    disabled={!train && !active && picked.length >= a.k}
                    aria-pressed={active}
                    onClick={() => update(id)}
                  >
                    {id} · {a.labels[label]} ({x}, {y})
                  </button>
                )
              })}
        </div>
      </fieldset>
      {a.mode === 'vote' && (
        <Choices
          label="Predicted label"
          options={a.labels}
          value={a.labels[Number(guess)] ?? ''}
          disabled={solved}
          onPick={(label) => change(`${picked}:${a.labels.indexOf(label)}`)}
        />
      )}
      {train && (
        <div className="lab-result" aria-live="polite">
          <span>Validation cases</span>
          <code>{errors.length ? `Missed ${errors.join(', ')}` : 'All match'}</code>
        </div>
      )}
    </>
  )
}
