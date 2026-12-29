import { Network, RotateCcw, Undo2 } from 'lucide-react'
import { type Tree, treeState, treeOrder } from '../engine/tree'
import type { PuzzleProps } from './Puzzle'
import { Lab } from './Lab'
import './tree.css'
type Props = PuzzleProps & { a: Tree }

export function TreeMap({ nodes, focus }: { nodes: Map<string, number>; focus?: string }) {
  const positions = new Map<string, { x: number; y: number }>()
  let xmax = 0,
    ymax = 0
  function place(path: string) {
    if (!nodes.has(path) && path !== focus) return
    place(`${path}L`)
    const x = xmax + 24,
      y = path.length * 54 + 24
    positions.set(path, { x, y })
    xmax += 48
    ymax = Math.max(ymax, y + 24)
    place(`${path}R`)
  }
  place('')
  const text = [...positions.keys()]
    .map(
      (p) =>
        `${p ? `${p.endsWith('L') ? 'Left' : 'Right'} of ${nodes.get(p.slice(0, -1))}` : 'Root'} is ${nodes.get(p) ?? 'empty'}${focus === p ? ', current' : ''}`,
    )
    .join('. ')
  if (!xmax) return <div className="tree-none">Choose a key for the root.</div>
  return (
    <svg className="tree-map" viewBox={`0 0 ${xmax} ${ymax}`} width={xmax} role="img" aria-label={text}>
      {[...positions].map(([path, { x, y }]) => {
        const parent = positions.get(path.slice(0, -1))
        if (!path || !parent) return null
        return (
          <line
            key={path}
            x1={parent.x}
            y1={parent.y}
            x2={x}
            y2={y}
            stroke={focus?.startsWith(path) ? '#ffda87' : '#afb9df'}
            strokeWidth="3"
          />
        )
      })}
      {[...positions].map(([path, { x, y }]) => (
        <g key={`node${path}`}>
          <circle
            cx={x}
            cy={y}
            r="18"
            fill={focus === path ? '#ffda87' : '#edeeff'}
            stroke="#1d284b"
            strokeWidth="2"
          />
          {focus === path && (
            <circle cx={x} cy={y} r="22" fill="none" stroke="#ffda87" strokeWidth="2" />
          )}
          <text
            x={x}
            y={y + 5}
            textAnchor="middle"
            fontSize="16"
            fontFamily="var(--mono)"
            fontWeight={710}
            fill="#151b34"
          >
            {nodes.get(path) ?? '∅'}
          </text>
        </g>
      ))}
    </svg>
  )
}
export function TreeScene({ a, answer, solved, change }: Props) {
  const state = treeState(a, answer)
  const build = a.mode === 'build'
  const order = build ? treeOrder(answer) : state.route
  const current = build ? undefined : state.path
  const label = build ? 'Insert keys' : a.mode === 'search' ? `Find ${a.target}` : `Insert ${a.target}`
  const full = !!answer.match(/[+-]$/)
  return (
    <Lab
      title={label}
      icon={<Network size={20} aria-hidden />}
      subtitle={state.height + (state.height === 1 ? ' level' : ' levels')}
      theme="iris"
    >
      <TreeMap nodes={state.nodes} focus={current} />
      <div className="tree-report" aria-live="polite">
        <p>
          {build ? 'Insertion order' : 'Visited'} · {order.join(' → ') || '—'}
        </p>
        {!build && (
          <span>
            {state.original === undefined
              ? state.issue || a.mode === 'search'
                ? 'Empty link'
                : `Attached ${a.target}`
              : `Current key ${state.original}`}
            {full && (answer.endsWith('+') ? ' · Found' : ' · Absent')}
          </span>
        )}
      </div>
      <div className="probe-tools">
        <button
          type="button"
          disabled={solved || !answer}
          onClick={() => change(build ? order.slice(0, -1).join(' ') : answer.slice(0, -1))}
        >
          <Undo2 size={16} aria-hidden />
          Undo move
        </button>
        <button type="button" disabled={solved || !answer} onClick={() => change('')}>
          <RotateCcw size={16} aria-hidden />
          Start over
        </button>
      </div>
    </Lab>
  )
}
export function TreeInput({ a, answer, solved, change }: Props) {
  const { path, original } = treeState(a, answer)
  if (a.mode === 'build')
    return (
      <fieldset className="lab-pick">
        <legend>Next key</legend>
        <div className="lab-buttons tiles">
          {a.keys.map((n) => (
            <button
              key={n}
              type="button"
              disabled={solved || treeOrder(answer).includes(n)}
              onClick={() => change([...treeOrder(answer), n].join(' '))}
            >
              {' '}
              {n}{' '}
            </button>
          ))}
        </div>
      </fieldset>
    )
  return (
    <fieldset className="lab-pick">
      <legend>Move from the current node</legend>
      <div className="lab-buttons">
        <button
          type="button"
          disabled={solved || original === undefined}
          onClick={() => change(`${path}L`)}
        >
          Left
        </button>
        <button
          type="button"
          disabled={solved || original === undefined}
          onClick={() => change(`${path}R`)}
        >
          Right
        </button>
      </div>
      {a.mode === 'search' && (
        <div className="lab-buttons tree-decision">
          <button
            type="button"
            disabled={solved}
            aria-pressed={answer.endsWith('+')}
            onClick={() => change(`${path}+`)}
          >
            Found
          </button>
          <button
            type="button"
            disabled={solved}
            aria-pressed={answer.endsWith('-')}
            onClick={() => change(`${path}-`)}
          >
            Absent
          </button>
        </div>
      )}
    </fieldset>
  )
}
