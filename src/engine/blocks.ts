export const blockLabels = {
  bell: 'When bell rings',
  tap: 'When tapped',
  up: 'Up',
  down: 'Down',
  left: 'Left',
  right: 'Right',
  twice: 'Repeat 2',
  three: 'Repeat 3',
  four: 'Repeat 4',
  end: 'End repeat',
}
export type Block = keyof typeof blockLabels
export interface Route {
  kind: 'route'
  mode: 'build' | 'predict' | 'trace'
  trigger: 'tap' | 'bell'
  chooseTrigger: boolean
  origin: string
  goal: string
  reefs: string[]
  limit: number
  mustRepeat?: boolean
  blocks: Block[]
  sample: string
}
export const dockCells = Array.from(
  { length: 20 },
  (_, index) => 'ABCDE'[index % 5] + (Math.floor(index / 5) + 1),
)
export const directions = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }
type Move = keyof typeof directions
type Step = { move: Move; block: number; round?: number; rounds?: number; after: boolean }
export const moveLimit = 40
export function stepLabel(s: Step) {
  const when = s.round ? ` · round ${s.round} of ${s.rounds}` : s.after ? ' · after the repeat' : ''
  return `Block ${s.block} · ${blockLabels[s.move]}${when}`
}
export function tokens(source: string): Block[] {
  return source.trim() ? (source.trim().split(/\s+/) as Block[]) : []
}
export function showBlocks(source: string) {
  return tokens(source)
    .map((b) => blockLabels[b])
    .join(' → ')
}

export function traceRoute(a: Route, source: string) {
  const cells = [a.origin]
  const steps: Step[] = []
  const blocks = tokens(source)
  const status = (message: string, result: 'stopped' | 'miss' | 'match' = 'stopped') => ({
    ok: result === 'match',
    ran: result !== 'stopped',
    cells,
    steps,
    message,
  })
  if (blocks.length > a.limit)
    return status(`Use at most ${a.limit} blocks. Look for a repeated sequence.`)
  if (!blocks.length)
    return status(
      a.chooseTrigger
        ? 'Start with the event that should wake the robot.'
        : 'Start by adding a movement block.',
    )
  if (blocks.some((b) => !a.blocks.includes(b))) return status('Use only blocks from the tray.')
  if (a.chooseTrigger) {
    const event = blocks.shift()
    if (event !== a.trigger)
      return status(
        `The robot stayed at ${a.origin}. The first block must listen for the ${a.trigger === 'bell' ? 'bell' : 'tap'}.`,
      )
  }
  const moves: Step[] = []
  const counts = { twice: 2, three: 3, four: 4 }
  let loop: { n: number; start: number } | undefined
  let ranLoop = false
  for (const [index, b] of blocks.entries()) {
    if (Object.hasOwn(counts, b)) {
      if (loop)
        return status(
          'This small robot can repeat one group at a time. Close it before starting a repeat inside it.',
        )
      loop = { n: counts[b as keyof typeof counts], start: moves.length }
    } else if (b === 'end') {
      if (!loop) return status('End repeat needs a matching Repeat block before it.')
      const body = moves.slice(loop.start)
      if (!body.length) return status('The repeated group is empty. Put a move before End repeat.')
      for (let round = 2; round <= loop.n; round++) moves.push(...body.map((s) => ({ ...s, round })))
      loop = undefined
      ranLoop = true
    } else if (Object.hasOwn(directions, b))
      moves.push({
        move: b as Move,
        block: index + (a.chooseTrigger ? 2 : 1),
        round: loop ? 1 : undefined,
        rounds: loop?.n,
        after: ranLoop,
      })
    else return status('An event starts a script. It cannot go between moves.')
  }
  if (loop) return status('Add End repeat after the moves you want to repeat.')
  if (!moves.length) return status('Add a movement block after the event.')
  if (moves.length > moveLimit)
    return status(`The route is too long. Keep it within ${moveLimit} moves.`)
  for (const [i, instruction] of moves.entries()) {
    const { move } = instruction
    const pos = dockCells.indexOf(cells[cells.length - 1])
    const [dx, dy] = directions[move]
    const x = (pos % 5) + dx,
      y = Math.floor(pos / 5) + dy
    const step = `Move ${i + 1} (${move})`
    if (x < 0 || x >= 5 || y < 0 || y >= 4)
      return status(`${step} leaves the board. Look at the last safe square.`)
    const next = dockCells[y * 5 + x]
    if (a.reefs.includes(next))
      return status(`${step} reaches a crate at ${next}. Change the order before this move.`)
    cells.push(next)
    steps.push(instruction)
  }
  const last = cells[cells.length - 1]
  if (a.mustRepeat && !ranLoop)
    return status(
      'You made a path. Try replacing its repeated moves with a Repeat block and End repeat.',
    )
  return last === a.goal
    ? status(`Arrived at ${last}.`, 'match')
    : status(
        `The robot stopped at ${last}. The parcel is on ${a.goal}. Compare their column letters and row numbers.`,
        'miss',
      )
}

export function landings(answer: string) {
  return answer ? answer.split(' ') : []
}
export function routeDraft(a: Route, answer: string) {
  if (a.mode === 'predict') return !answer || dockCells.includes(answer)
  if (a.mode === 'trace')
    return answer.length < moveLimit * 3 && landings(answer).every((c) => dockCells.includes(c))
  const blocks = tokens(answer)
  return blocks.length <= a.limit && blocks.every((b) => a.blocks.includes(b))
}

/** The origin is already on the board. Each entry predicts one landing. */
export function matchingMoves(cells: string[], predicted: string[]) {
  let i = 0
  while (i < predicted.length && predicted[i] === cells[i + 1]) i++
  return i
}

export function routeError(a: Route, answer: string) {
  if (a.mode === 'build') {
    const trip = traceRoute(a, answer)
    return trip.ok ? undefined : trip.message
  }
  if (a.mode === 'trace') {
    if (!routeDraft(a, answer)) return 'Choose squares on the board, one per movement.'
    const { cells, steps } = traceRoute(a, a.sample)
    const predicted = landings(answer)
    const i = matchingMoves(cells, predicted)
    if (i === steps.length) {
      if (i === predicted.length) return
      return `The program ended at ${cells[i]} after ${i} moves. You added ${predicted[i]}. Which block could still run?`
    }
    const choice = predicted[i] ? `You chose ${predicted[i]}.` : 'Your route stops here.'
    return `Move ${i + 1} starts at ${cells[i]}. ${choice} Check ${stepLabel(steps[i])}.`
  }
  if (!dockCells.includes(answer))
    return 'Choose the square where the robot finishes. The column is a letter and the row is a number.'
  if (answer === a.goal) return
  const path = traceRoute(a, a.sample).cells
  const at = path.indexOf(answer)
  if (at >= 0)
    return `You chose ${answer}. That’s ${at === 0 ? 'the starting square' : `a stop after move ${at}`}. Check what still runs after that.`
  if (a.reefs.includes(answer)) return `${answer} has a crate. Check whether a move went the wrong way.`
  if (path.length === 1)
    return `The robot never left ${a.origin}. Check which event this script listens for.`
  return `You chose ${answer}. The first move takes the robot from ${a.origin} to ${path[1]}. Continue from there, one block at a time.`
}
