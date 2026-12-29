export interface Line {
  kind: 'line'
  arrivals: string[]
  goal: string[]
  space: number
  load: number
  /** After this many departures all remaining arrivals must enter before service resumes. */
  pauseAfter?: number
  sample: string
}
export function lineStart(_a: Line) {
  return ''
}
export function lineExample(a: Line) {
  return a.sample
}
export function lineDraft(a: Line, answer: string) {
  if (!answer) return true
  return /^(stack|queue)( [+-])*$/.test(answer) && answer.split(' ').length <= a.arrivals.length * 2 + 1
}
export function runLine(a: Line, answer: string) {
  const [mode, ...log] = answer.split(' ')
  const waiting: string[] = [],
    output: string[] = []
  let entered = 0,
    issue = ''
  const paused = () => output.length === a.pauseAfter && entered < a.arrivals.length
  const pauseMessage = () =>
    `Service is paused. Add ${a.arrivals.slice(entered).join(' and ')} before the next removal.`
  let divergence: { removal: number; prefix: string; removed: string; expected: string } | undefined
  for (const [i, op] of log.entries()) {
    if (op === '+') {
      if (waiting.length === a.space) issue = 'At capacity. Remove an item to make space first.'
      else if (entered === a.arrivals.length) issue = 'All arrivals have already entered.'
      else waiting.push(a.arrivals[entered++])
    } else {
      if (paused()) issue = pauseMessage()
      else if (!waiting.length) issue = 'You cannot remove an item from an empty collection.'
      else if (entered < a.load) issue = `Load the first ${a.load} arrivals before the first removal.`
      else {
        const removed = mode === 'stack' ? waiting.pop() : waiting.shift()
        if (removed) {
          const expected = a.goal[output.length]
          if (!divergence && removed !== expected)
            divergence = {
              removal: output.length + 1,
              prefix: [mode, ...log.slice(0, i)].join(' '),
              removed,
              expected,
            }
          output.push(removed)
        }
      }
    }
    if (issue) {
      issue = `Move ${i + 1}. ${issue}`
      break
    }
  }
  return {
    mode,
    log,
    waiting,
    output,
    entered,
    issue,
    paused: paused(),
    pause: paused() ? pauseMessage() : undefined,
    divergence,
  }
}
export function lineError(a: Line, answer: string) {
  if (!lineDraft(a, answer) || !answer)
    return 'Choose a stack or a queue. Then add or remove an item to see how it behaves.'
  const { mode, output, issue, pause, divergence } = runLine(a, answer)
  if (divergence) {
    const { removal, removed, expected } = divergence
    const difference = `Removal ${removal} gave ${removed}. You need ${expected}.`
    if (mode === 'queue')
      return `${difference} A queue always removes the earliest waiting item. Which rule can reverse their order?`
    const arrival = a.arrivals.indexOf(expected)
    if (removal === 1 && arrival >= 0 && arrival < a.load - 1)
      return `${difference} ${a.arrivals[arrival + 1]} sits above ${expected} on a stack. Both must arrive before the first removal. Try the other rule with the same moves.`
    return `${difference} A stack removes the newest waiting item. Check the timing of your last add.`
  }
  if (issue) return issue
  if (pause) return pause
  if (output.length < a.goal.length)
    return `The next item to remove should be ${a.goal[output.length]}. Check which arrivals are still waiting.`
}
export function lineIssues(a: Line) {
  if (
    a.arrivals.length < 2 ||
    a.arrivals.length > 5 ||
    new Set(a.arrivals).size !== a.arrivals.length ||
    !a.arrivals.every((n) => /^[A-Za-z]{1,8}$/.test(n))
  )
    return ['need two to five distinct item names']
  if (a.arrivals.slice().sort().join() !== a.goal.slice().sort().join())
    return ['the departure order must contain every arrival']
  if (
    !Number.isInteger(a.load) ||
    !Number.isInteger(a.space) ||
    a.load < 1 ||
    a.load > a.space ||
    a.space > a.arrivals.length
  )
    return ['invalid capacity or initial group']
  if (
    a.pauseAfter !== undefined &&
    (!Number.isInteger(a.pauseAfter) ||
      a.pauseAfter < 1 ||
      a.pauseAfter >= a.arrivals.length ||
      a.arrivals.length - a.pauseAfter > a.space)
  )
    return ['choose a pause that leaves room for all remaining arrivals']
  return []
}
