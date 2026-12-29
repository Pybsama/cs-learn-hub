export type Datum = [number, number, 0 | 1]
export type Neighbor = {
  kind: 'neighbor'
  labels: [string, string]
  axes: [string, string]
  data: Datum[]
  queries: Datum[]
  k: 1 | 3
  sample: string
} & ({ mode: 'train'; fixed: number; limit: number } | { mode: 'vote' } | { mode: 'audit' })

export const letter = (i: number) => String.fromCharCode(65 + i)
export function forecast(a: Neighbor, answer: string, index: number) {
  const [x, y] = a.queries[index]
  // Target labels stay out of every distance and vote.
  const examples = a.data.map(([u, v, label], i) => ({
    letter: letter(i),
    x: u,
    y: v,
    label,
    distance: Math.abs(u - x) + Math.abs(v - y),
    active: a.mode !== 'train' || i < a.fixed || answer.includes(letter(i)),
  }))
  const voters = examples
    .filter((row) => row.active)
    .sort((p, q) => p.distance - q.distance || p.letter.charCodeAt(0) - q.letter.charCodeAt(0))
    .slice(0, a.k)
  const vote = voters.filter((r) => r.label === 1).length > a.k / 2 ? 1 : 0
  return { examples, voters, vote }
}
export function mistakes(a: Neighbor, answer: string) {
  return a.queries.flatMap((q, i) => (forecast(a, answer, i).vote !== q[2] ? [i + 1] : []))
}
export function neighborError(a: Neighbor, answer: string) {
  if (!neighborDraft(a, answer)) return 'Choose each example once, using the available letters or cases.'
  if (a.mode === 'vote') {
    const [picked, label] = answer.split(':')
    const { voters, vote, examples } = forecast(a, answer, 0)
    if (picked.length !== a.k)
      return `Choose the ${a.k === 1 ? 'closest example' : 'three closest examples'} before deciding the label.`
    const missing = voters.find((item) => !picked.includes(item.letter))
    if (missing) {
      const extra = examples.find((e) => picked.includes(e.letter) && !voters.includes(e))
      const reason =
        missing.distance === extra?.distance
          ? 'Break this tie with the earlier letter.'
          : `It is closer than ${extra?.letter} at distance ${extra?.distance}.`
      return `${missing.letter} is ${missing.distance} steps away. ${reason} Add the horizontal and vertical gaps.`
    }
    if (label === '-') return 'Choose the label the model would predict from those neighbours.'
    if (label !== String(vote))
      return `${voters.filter((v) => v.label === vote).length} of the ${a.k} nearest vote for ${a.labels[vote]}. Each selected neighbour gets one vote.`
    return
  }
  if (a.mode === 'audit') {
    if (!answer) return 'Select each case where the predicted label differs from the recorded one.'
    for (const [i, q] of a.queries.entries()) {
      const { vote } = forecast(a, answer, i)
      if (answer.includes(String(i + 1)) && vote === q[2])
        return `Case ${i + 1} is a match. Prediction and recorded label agree on ${a.labels[vote]}.`
      if (!answer.includes(String(i + 1)) && vote !== q[2])
        return `Case ${i + 1} predicts ${a.labels[vote]}, but the label is ${a.labels[q[2]]}. Include this mismatch.`
    }
    return
  }
  if (a.mode === 'train') {
    if (answer.length > a.limit)
      return `Add at most ${a.limit} ${a.limit === 1 ? 'example' : 'examples'}. Remove one and compare.`
    const miss = mistakes(a, answer)[0]
    if (!miss) return
    const { vote, voters } = forecast(a, answer, miss - 1)
    return `Case ${miss} uses ${voters.map((v) => v.letter).join(', ')} and predicts ${a.labels[vote]}. Its recorded label is ${a.labels[a.queries[miss - 1][2]]}. Check which examples are close to this case.`
  }
}
export const neighborStart = (a: Neighbor) => (a.mode === 'vote' ? ':-' : '')
export const neighborExample = (a: Neighbor) => a.sample
const allowed = (s: string, options: string[]) =>
  new Set(s).size === s.length && [...s].every((c) => options.includes(c))
export function neighborDraft(a: Neighbor, answer: string) {
  if (answer.length > 12) return false
  if (a.mode === 'audit')
    return allowed(
      answer,
      a.queries.map((_, i) => String(i + 1)),
    )
  const keys = a.data.map((_, i) => letter(i))
  if (a.mode === 'train') return allowed(answer, keys.slice(a.fixed))
  const parts = answer.split(':')
  return (
    parts.length === 2 &&
    ['0', '1', '-'].includes(parts[1]) &&
    parts[0].length <= a.k &&
    allowed(parts[0], keys)
  )
}
export function neighborIssues(a: Neighbor) {
  const rows = [...a.data, ...a.queries]
  const labels = [...a.labels, ...a.axes]
  if (
    !['train', 'vote', 'audit'].includes(a.mode) ||
    !a.sample ||
    ![1, 3].includes(a.k) ||
    labels.length !== 4 ||
    new Set(labels).size !== 4 ||
    labels.some((s) => !s.trim() || s.length > 10) ||
    a.data.length < a.k ||
    a.data.length > 7 ||
    !a.queries.length ||
    a.queries.length > 4 ||
    (a.mode === 'vote' && a.queries.length !== 1) ||
    (a.mode === 'train' &&
      (!Number.isInteger(a.fixed) ||
        !Number.isInteger(a.limit) ||
        a.limit < 1 ||
        a.fixed < a.k ||
        a.fixed + a.limit > a.data.length)) ||
    rows.some(
      ([x, y, c]) =>
        ![x, y].every((n) => Number.isInteger(n) && n >= 0 && n <= 6) || ![0, 1].includes(c),
    ) ||
    new Set(rows.map(([x, y]) => x * 7 + y)).size !== rows.length
  )
    return ['invalid or overlapping example and evaluation data']
  return neighborError(a, a.sample) ? ['unreachable prediction'] : []
}

type Spot = { x: number; y: number }
/** Only draw shortest paths. If every route crosses another marker, the
 * endpoint ring and the distance readout still identify the voter. */
export function guidePath(u: number, v: number, end: Spot, examples: Spot[]): [number, number][] {
  const blocked = new Set(
    examples.filter((e) => e.x !== end.x || e.y !== end.y).map((e) => e.x * 7 + e.y),
  )
  function visit(x: number, y: number, vertical = false): [number, number][] {
    if (x === end.x && y === end.y) return [[x, y]]
    if (blocked.has(x * 7 + y)) return []
    const paths: [number, number][] = []
    if (x !== end.x) paths.push([x + Math.sign(end.x - x), y])
    if (y !== end.y) paths.push([x, y + Math.sign(end.y - y)])
    if (vertical) paths.reverse()
    for (const [i, j] of paths) {
      const tail = visit(i, j, i === x)
      if (tail.length) return [[x, y], ...tail]
    }
    blocked.add(x * 7 + y)
    return []
  }
  return visit(u, v)
}
