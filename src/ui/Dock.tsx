import { useGridKeys } from './useGridKeys'
import { Glyph } from '../art/Glyph'
import { useRef, useState } from 'react'
import {
  type Block,
  blockLabels,
  dockCells,
  landings,
  matchingMoves,
  moveLimit,
  type Route,
  stepLabel,
  tokens,
  traceRoute,
} from '../engine/blocks'
import type { PuzzleProps } from './Puzzle'
import './dock.css'

const marks = {
  bell: 'Bell',
  tap: 'Hand',
  up: 'ArrowUp',
  right: 'ArrowRight',
  left: 'ArrowLeft',
  down: 'ArrowDown',
  twice: 'Repeat2',
  three: 'Repeat2',
  four: 'Repeat2',
  end: 'CornerDownLeft',
} as const
function BlockFace({ block }: { block: Block }) {
  return (
    <>
      <Glyph name={marks[block]} size={16} />
      {blockLabels[block]}
    </>
  )
}

type Props = PuzzleProps & { route: Route }

export function Dock({ route: a, answer, change, task, help, solved, checked, showingFeedback }: Props) {
  const trace = a.mode === 'trace'
  const predict = a.mode !== 'build'
  const guesses = trace ? landings(answer) : []
  const latest = trace ? guesses.at(-1) : answer
  const grid = useRef<HTMLFieldSetElement>(null)
  const cellKeys = useGridKeys(5, dockCells.length, dockCells.indexOf(latest || a.origin))
  const trip = traceRoute(a, predict ? a.sample : answer)
  const prefix = matchingMoves(trip.cells, guesses)
  const [cursor, setCursor] = useState<{ source: string; position: number; checked: boolean }>()
  const setFocus = (position: number) =>
    setCursor({ source: answer, position, checked: showingFeedback })
  const position =
    cursor?.source === answer && cursor.checked === showingFeedback ? cursor.position : undefined
  const checkedRoute = showingFeedback && !!answer
  const canReplay =
    solved ||
    (trace ? checkedRoute : checked) ||
    help > 1 ||
    (!predict && task.role !== 'challenge' && task.role !== 'review')
  // After a guided step, a new pick always returns the board to the learner's route.
  const canTrace = canReplay && (!trace || checkedRoute || position !== undefined)
  const moves = canTrace ? trip.cells : [a.origin, ...guesses]
  const initial = trace && checkedRoute && !solved ? prefix + 1 : moves.length - 1
  const index = Math.min(position ?? initial, moves.length - 1)
  const here = moves[index]
  const pick = trace && canTrace ? guesses[index - 1] : latest
  const full = guesses.length === moveLimit
  const undo = (keep: number) => {
    setCursor(undefined)
    change(guesses.slice(0, keep).join(' '))
    grid.current?.querySelectorAll('button')[dockCells.indexOf(guesses[keep - 1] ?? a.origin)]?.focus()
  }
  const guide = `Start at ${a.origin}. ${predict ? '' : `Parcel on ${a.goal}. `}${a.reefs.length ? `Crates on ${a.reefs.join(', ')}.` : 'No crates.'}`
  return (
    <div className="scene dock">
      <div className="dock-box">
        <div className="dock-heading">
          <strong>
            {a.chooseTrigger ? (
              a.trigger === 'bell' ? (
                <>
                  <Glyph name="Bell" size={17} />
                  Bell rings
                </>
              ) : (
                <>
                  <Glyph name="Hand" size={17} />
                  Robot tapped
                </>
              )
            ) : (
              'Dock map'
            )}
          </strong>
          <span>
            {predict ? (
              `Start ${a.origin}`
            ) : (
              <>
                <Glyph name="Package" size={16} />
                Parcel {a.goal}
              </>
            )}
          </span>
        </div>
        <fieldset ref={grid} className="dock-grid" data-key-grid="" aria-label={guide}>
          {dockCells.map((cell) => {
            const visited = moves.slice(0, index).includes(cell)
            const crate = a.reefs.includes(cell)
            const contents =
              cell === here
                ? 'Robot'
                : crate
                  ? 'Crate'
                  : !predict && cell === a.goal
                    ? 'Parcel'
                    : visited
                      ? 'Visited'
                      : ''
            const selected = predict && pick === cell
            const info = (
              <>
                <small>{cell}</small>
                {cell === here ? (
                  <img alt="" src="/mark.svg" />
                ) : crate ? (
                  <span className="crate" />
                ) : !predict && cell === a.goal ? (
                  <span className="parcel">
                    <Glyph name="Package" size={26} />
                  </span>
                ) : visited ? (
                  <i />
                ) : null}
              </>
            )
            const attr = {
              className: 'dock-square',
              'data-visited': visited,
              'data-selected': selected,
              'data-target': !predict && cell === a.goal,
            }
            return predict ? (
              <button
                key={cell}
                type="button"
                disabled={solved}
                aria-label={`Choose ${cell}`}
                aria-describedby={`square-${cell}`}
                {...cellKeys(dockCells.indexOf(cell))}
                aria-pressed={trace ? undefined : selected}
                aria-disabled={full || undefined}
                {...attr}
                onClick={() => {
                  if (full) return
                  setCursor(undefined)
                  change(trace ? [...guesses, cell].join(' ') : cell)
                }}
              >
                {info}
                <span className="sr-only" id={`square-${cell}`}>
                  {contents || 'Empty'}
                  {trace && selected ? ' · your pick' : ''}
                </span>
              </button>
            ) : (
              <div key={cell} {...attr}>
                {info}
                <span className="sr-only">{contents}</span>
              </div>
            )
          })}
        </fieldset>
        <div className="dock-steps">
          <span role="status">
            {trace && !canTrace
              ? full
                ? `${moveLimit} moves. Undo to make room.`
                : latest
                  ? `Your move ${index} · ${latest}`
                  : 'Choose the first landing'
              : predict && !canTrace
                ? answer
                  ? `Your pick · ${answer}`
                  : 'Pick a square'
                : `Robot at ${here}${moves.length > 1 ? ` · ${index} of ${moves.length - 1}` : ''}`}
            {canTrace && index > 0 && (
              <small>
                {stepLabel(trip.steps[index - 1])}
                {trace && pick && here !== pick ? ` · you chose ${pick}` : ''}
              </small>
            )}
          </span>
          {canReplay && trip.steps.length > 0 && (
            <div>
              <button type="button" aria-label="Rewind route" onClick={() => setFocus(0)}>
                <Glyph name="RotateCcw" size={17} />
              </button>
              <button
                type="button"
                onClick={() => setFocus(canTrace && index < trip.steps.length ? index + 1 : 1)}
              >
                Step <Glyph name="StepForward" size={17} />
              </button>
            </div>
          )}
        </div>
        {trace && !solved && !!guesses.length && (
          <div className="dock-undo">
            <button type="button" onClick={() => undo(guesses.length - 1)}>
              Undo last move
            </button>
            {showingFeedback && prefix + 1 < guesses.length && (
              <button type="button" onClick={() => undo(prefix)}>
                Undo from move {prefix + 1}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export function DockProgram({ route: a, answer, change, solved }: Props) {
  const predict = a.mode !== 'build'
  const program = tokens(predict ? a.sample : answer)
  const full = program.length >= a.limit
  return (
    <div className="program">
      {!predict && (
        <div className="block-tray">
          {a.blocks.map((b) => (
            <button
              type="button"
              key={b}
              disabled={solved || full}
              aria-label={`Add ${blockLabels[b]}`}
              onClick={() => change([...program, b].join(' '))}
              data-kind={
                marks[b] === 'Repeat2' || b === 'end'
                  ? 'loop'
                  : b === 'tap' || b === 'bell'
                    ? 'event'
                    : 'move'
              }
            >
              <BlockFace block={b} />
            </button>
          ))}
        </div>
      )}
      <div className="program-label">
        <strong>{predict ? 'Program' : 'Your program'}</strong>
        {!predict && (
          <span>
            {program.length} of {a.limit} blocks
          </span>
        )}
      </div>
      <div className="block-sequence">
        {program.length === 0 && <span>Add blocks in order</span>}
        {program.map((block, i) => {
          const position = i + 1
          const body = (
            <>
              <span>{position}</span>
              <BlockFace block={block} />
            </>
          )
          return predict ? (
            <div key={position}>{body}</div>
          ) : (
            <button
              type="button"
              key={position}
              disabled={solved}
              onClick={() => change(program.filter((_, k) => k !== i).join(' '))}
            >
              <i className="sr-only">Remove block </i>
              {body}
              <Glyph name="X" size={14} />
            </button>
          )
        })}
      </div>
      {a.mode === 'trace' ? (
        <p className="picked" aria-live="polite">
          {answer
            ? `Your route · ${[a.origin, ...landings(answer)].join(' → ')}`
            : 'Choose each landing by touch or use the arrow keys and Space.'}
        </p>
      ) : predict ? (
        <p className="picked" aria-live="polite">
          {answer ? `You chose ${answer}.` : 'Choose a square by touch or use the arrow keys and Space.'}
        </p>
      ) : (
        <button
          type="button"
          disabled={!program.length || solved}
          className="bare"
          onClick={() => change('')}
        >
          <Glyph name="RotateCcw" size={16} /> Clear program
        </button>
      )}
    </div>
  )
}
