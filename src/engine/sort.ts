export type Sort = { kind: 'sort' } & (
  | { method: 'bubble' | 'selection'; values: number[] }
  | { method: 'merge'; left: number[]; right: number[]; stable: boolean }
)
export type Move = 'swap' | 'keep' | 'take' | 'left' | 'right'
export const moveNames: Record<Move, string> = {
  swap: 'Swap pair',
  keep: 'Keep',
  take: 'New minimum',
  left: 'Take left',
  right: 'Take right',
}
export function sortStart(_a: Sort) {
  return ''
}
export function moves(answer: string) {
  return (answer ? answer.split(' ') : []) as Move[]
}
function exchange(row: number[], i: number, j: number) {
  ;[row[i], row[j]] = [row[j], row[i]]
}
export function sortDraft(a: Sort, answer: string) {
  const log = moves(answer)
  if (a.method === 'merge')
    return (
      log.every((m) => m === 'left' || m === 'right') &&
      log.filter((m) => m === 'left').length <= a.left.length &&
      log.filter((m) => m === 'right').length <= a.right.length
    )
  return (
    log.length < a.values.length &&
    log.every((m) => m === 'keep' || (a.method === 'selection' ? m === 'take' : m === 'swap'))
  )
}

export function pass(a: Sort, answer: string) {
  const log = moves(answer)
  const row = a.method === 'merge' ? [] : a.values.slice()
  const remaining =
    a.method === 'merge' ? { left: a.left.slice(), right: a.right.slice() } : { left: [], right: [] }
  let min = 0,
    swaps = 0,
    comparisons = 0
  let mistake: { index: number; note: string } | undefined
  const turns = a.method === 'merge' ? a.left.length + a.right.length : row.length - 1
  let desired: Move = 'keep'
  let pair: number[] = []
  for (let i = 0; i < turns; i++) {
    const move = log[i]
    if (a.method === 'merge') {
      const l = remaining.left[0],
        r = remaining.right[0]
      desired = r === undefined || (l !== undefined && l <= r) ? 'left' : 'right'
      if (!move) break
      if (l !== undefined && r !== undefined) {
        comparisons++
        if (move !== desired && (l !== r || a.stable)) {
          mistake ??= {
            index: i,
            note:
              l === r
                ? `The heads tie at ${l}. For a stable merge, use the earlier left item first.`
                : `The heads are ${l} and ${r}. A larger item cannot be undone by appending the smaller one later.`,
          }
        }
      }
      const value = move === 'left' ? remaining.left.shift() : remaining.right.shift()
      if (value !== undefined) row.push(value)
    } else {
      const bubble = a.method === 'bubble'
      const left = bubble ? i : min,
        right = i + 1
      const x = row[left],
        y = row[right]
      pair = [left, right]
      desired = x > y ? (bubble ? 'swap' : 'take') : 'keep'
      if (!move) break
      comparisons++
      if (move !== desired) {
        mistake ??= {
          index: i,
          note: bubble
            ? `The pair is ${x} then ${y}. Swap only when the left value is larger.`
            : `The current minimum is ${x} and the candidate is ${y}. Replace only with a smaller value.`,
        }
      }
      if (move === 'swap') {
        exchange(row, left, right)
        swaps++
      }
      if (move === 'take') min = right
      if (!bubble && i === turns - 1 && min !== 0) {
        exchange(row, 0, min)
        swaps++
      }
    }
  }
  const done = log.length === turns
  return {
    row,
    remaining,
    turns,
    comparisons,
    min,
    swaps,
    desired,
    mistake,
    done,
    pair: done ? [] : pair,
  }
}
export function sortExample(a: Sort) {
  const log: Move[] = []
  while (log.length < 8) {
    const state = pass(a, log.join(' '))
    if (state.done) break
    log.push(state.desired)
  }
  return log.join(' ')
}
export function sortError(a: Sort, answer: string) {
  if (!sortDraft(a, answer)) return 'Use a move offered by this sorting method.'
  const { mistake, done, turns } = pass(a, answer)
  if (mistake) return `First difference at move ${mistake.index + 1}. ${mistake.note}`
  if (!done)
    return `You have made ${moves(answer).length} of ${turns} moves. ${a.method === 'merge' ? 'Move the smaller available head next.' : 'Compare the highlighted pair.'}`
}
export function sortIssues(a: Sort) {
  const all = a.method === 'merge' ? [...a.left, ...a.right] : a.values
  if (all.length < 3 || all.length > 7 || !all.every((n) => Number.isInteger(n) && n >= 0 && n <= 9))
    return ['use 3 to 7 single digit values']
  if (a.method === 'merge') {
    if (
      typeof a.stable !== 'boolean' ||
      [a.left, a.right].some((v) => !v.length || v.some((n, i) => i && n < v[i - 1]))
    )
      return ['merge two nonempty sorted runs']
  } else if (!['selection', 'bubble'].includes(a.method)) return ['missing sorting method']
  return []
}
