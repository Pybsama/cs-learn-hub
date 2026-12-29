export interface Chain {
  kind: 'chain'
  mode: 'link' | 'trace'
  slots: string
  start: string
  goal: string
  limit: number
  sample: string
}
export function chainStart(_a: Chain) {
  return ''
}
export function chainExample(a: Chain) {
  return a.sample
}
export function edges(answer: string) {
  return answer ? answer.split(' ') : []
}
export function chainDraft(a: Chain, answer: string) {
  const moves = edges(answer)
  if (moves.length > a.limit) return false
  if (a.mode === 'trace') return moves.every((id) => id.length === 1 && a.slots.includes(id))
  return moves.every((move) => {
    const [from, to] = move.split(':')
    return (
      move.split(':').length === 2 &&
      !!from &&
      !!to &&
      (from === 'head' || (from.length === 1 && a.slots.includes(from))) &&
      (to === 'end' || (to.length === 1 && a.slots.includes(to)))
    )
  })
}
export function walkLinks(a: Chain, answer: string) {
  const links = new Map<string, string>([...a.slots].map((id) => [id, 'end']))
  links.set('head', a.start[0] ?? 'end')
  for (const [i, node] of [...a.start].entries()) links.set(node, a.start[i + 1] ?? 'end')
  function path(pos = links.get('head') ?? 'end') {
    const order: string[] = []
    while (pos !== 'end') {
      if (order.includes(pos)) return { order, cycle: pos }
      order.push(pos)
      pos = links.get(pos) ?? 'end'
    }
    return { order, cycle: '' }
  }
  let issue = ''
  const required = [...a.start].filter((id) => a.goal.includes(id))
  if (a.mode === 'link')
    for (const [k, move] of edges(answer).entries()) {
      const [from, to] = move.split(':')
      links.set(from, to)
      const { order, cycle } = path()
      const lost = required.find((id) => !order.includes(id))
      if (cycle)
        issue = `Step ${k + 1} creates a cycle. You would visit ${cycle} again instead of reaching the end.`
      else if (from !== 'head' && !order.includes(from) && path(from).cycle)
        issue = `Step ${k + 1} creates a cycle outside the route. Starting at ${from} would bring you back to ${from}.`
      else if (lost)
        issue = `Step ${k + 1} cuts off ${lost} from head. Keep the old tail reachable before replacing this link.`
      if (issue) break
    }
  const route = path()
  const outside = [...a.slots].filter((id) => !route.order.includes(id))
  return { links, issue, ...route, outside }
}
export function chainError(a: Chain, answer: string) {
  if (!chainDraft(a, answer)) return 'Use the available nodes and stay inside the move limit.'
  const { issue, order } = walkLinks(a, answer)
  if (issue) return issue
  const expected = [...a.goal]
  const actual = a.mode === 'trace' ? edges(answer) : order
  const diff = expected.findIndex((v, i) => v !== actual[i])
  if (diff === -1)
    return actual.length === expected.length
      ? undefined
      : `The requested path is complete, but it continues to ${actual[expected.length]}. Where should it end?`
  if (a.mode === 'trace')
    return diff
      ? `The first ${diff} visits match. Follow the next arrow from ${expected[diff - 1]}.`
      : 'Begin at the node named by head, wherever it sits in storage.'
  const location = diff ? `${expected[diff - 1]}.next` : 'head'
  return `${location} currently leads to ${actual[diff] ?? 'the end'}. It should lead to ${expected[diff]}.`
}
export function chainIssues(a: Chain) {
  const errors = []
  if (!/^[A-Z]{2,5}$/.test(a.slots) || new Set(a.slots).size !== a.slots.length)
    errors.push('use two to five distinct nodes')
  if (!['link', 'trace'].includes(a.mode) || !Number.isInteger(a.limit) || a.limit < 1 || a.limit > 6)
    errors.push('choose a short trace or link task')
  for (const order of [a.start, a.goal])
    if (
      !order.length ||
      ![...order].every((id) => a.slots.includes(id)) ||
      new Set(order).size !== order.length
    )
      errors.push('use a valid, acyclic path')
  if (a.mode === 'trace' && a.goal !== a.start) errors.push('trace the supplied chain')
  return errors
}
