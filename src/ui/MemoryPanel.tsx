import { MemoryStick } from 'lucide-react'
import { type Memory, runMemory } from '../engine/memory'
import { blockName, type Block } from '../engine/heap'
import type { PuzzleProps } from './Puzzle'
import { Lab } from './Lab'
import { Timeline, Instructions } from './Deck'
import './memory.css'
type Props = PuzzleProps & { a: Memory }

function Slots({ block, id }: { block?: Block; id: string }) {
  const contents = block?.text === undefined ? '' : `${block.text}_`
  return (
    <div className="memory-slot" data-live={!!block?.live}>
      <span>
        {id} · {!block ? 'unused' : block.live ? `${block.capacity} bytes` : 'released'}
      </span>
      {block?.live ? (
        <div className="byte-block">
          {Array.from({ length: block.capacity }, (_, k) => {
            const index = k + 1
            return <b key={index}>{contents[k] === '_' ? '\\0' : (contents[k] ?? '?')}</b>
          })}
        </div>
      ) : (
        <b>—</b>
      )}
    </div>
  )
}
export function MemoryScene(props: Props) {
  const { a, answer } = props
  const d = runMemory(a, answer)
  const dynamic = a.mode === 'heap'
  const ids = dynamic ? ['A', 'B'] : ['x', 'y']
  const arrows = (['p', 'q'] as const).map((name) => {
    const id = dynamic ? d.refs[name] : ids.indexOf(d.cells[name])
    const invalid = dynamic && id !== null && !d.blocks[id].live
    return {
      name,
      id: invalid ? null : id,
      reads: invalid ? 'invalid' : id === null ? 'NULL' : `&${ids[id]}`,
    }
  })
  return (
    <Lab
      icon={<MemoryStick size={20} aria-hidden />}
      title={dynamic ? 'Buffer lab' : 'Memory map'}
      subtitle={dynamic ? 'Simulated heap' : 'Model addresses'}
    >
      <div className="diagram" aria-live="polite">
        <div className="memory-pair">
          {arrows.map(({ name, reads }) => (
            <code key={name}>
              {name} → {reads}
            </code>
          ))}
        </div>
        <svg width="100%" height="59" preserveAspectRatio="none" viewBox="0 0 300 60" aria-hidden>
          {arrows.map(({ id, name }, k) => {
            if (id === null) return null
            const start = k * 150 + 75
            const end = id * 150 + 60 + k * 30
            const color = k ? '#ffda84' : '#82f4d7'
            return (
              <g key={name} stroke={color} strokeWidth="3" fill="none">
                <path d={`M${start} 0 C${start} 32 ${end} 25 ${end} 53`} />
                <path d={`M${end - 5} 48 l5 8 5 -8`} />
              </g>
            )
          })}
        </svg>
        <div className="memory-pair">
          {dynamic
            ? ids.map((id, i) => <Slots key={id} id={blockName(i)} block={d.blocks[i]} />)
            : (['x', 'y'] as const).map((name) => (
                <div key={name} className="memory-slot">
                  <span>
                    {name} at &amp;{name}
                  </span>
                  <b>{d.cells[name]}</b>
                </div>
              ))}
        </div>
      </div>
      {dynamic && (
        <div className="trace-result">
          Printed <code className="trace-out">{d.output.join(' ') || '—'}</code>
        </div>
      )}
      <div className="memory-note" data-error={!!d.error} aria-live="polite">
        {d.error ?? d.note}
      </div>
      <Timeline {...props} stopped={!!d.error} />
    </Lab>
  )
}
export function MemoryInput(props: Props) {
  const { a, answer } = props
  return (
    <>
      <Instructions {...props} stopped={!!runMemory(a, answer).error} />
      {a.mode === 'heap' && (
        <p className="model-note">
          The model checks each step. put, copy and print stand for string operations. ? marks an
          unwritten byte.
        </p>
      )}
    </>
  )
}
