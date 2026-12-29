export type Point = [number, number]
export type Decision = {
  kind: 'decision'
  music?: boolean
  features: [string, string]
  leaves: [string, string, string]
  rule: string
  starter: string
  sample: string
  probe: Point
} & (
  | { mode: 'repair'; fields?: number[] }
  | { mode: 'find'; target: string; total?: number }
  | { mode: 'predict' }
  | { mode: 'contrast'; second: string }
)

export function decisions(rule: string) {
  const [first, x, y] = rule.split(' ').map(Number)
  return { order: [first, 1 - first], cuts: [x, y] }
}
export function traceDecision(a: Decision, rule: string, point: Point) {
  const { order, cuts } = decisions(rule)
  const [first, second] = order
  const path = point[first] >= cuts[first] ? 'Y' : point[second] >= cuts[second] ? 'NY' : 'NN'
  const leaf = path === 'Y' ? first : path === 'NY' ? second : 2
  return { path, leaf, outcome: a.leaves[leaf] }
}
export const pointLabel = (a: Decision, [x, y]: Point) => `${a.features[0]} ${x}, ${a.features[1]} ${y}`
export function firstDifference(a: Decision, rule: string) {
  for (let x = 0; x <= 6; x++)
    for (let y = 0; y <= 6; y++) {
      const point: Point = [x, y]
      const expected = traceDecision(a, a.rule, point)
      const found = traceDecision(a, rule, point)
      if (found.outcome !== expected.outcome) return { expected, found, point }
    }
}
export function decisionError(a: Decision, answer: string) {
  if (!decisionDraft(a, answer)) return 'Choose a path or setting shown in the diagram.'
  if (a.mode === 'predict') {
    const { path } = traceDecision(a, a.rule, a.probe)
    const { order, cuts } = decisions(a.rule)
    for (const [i, bit] of [...path].entries()) {
      const k = order[i]
      if (!answer[i])
        return i
          ? 'Now answer the second question reached by your No branch.'
          : 'Answer the first question to begin the path.'
      if (answer[i] !== bit) {
        return `${a.features[k]} is ${a.probe[k]}. The test asks for at least ${cuts[k]}, so take the ${bit === 'Y' ? 'Yes' : 'No'} branch.${bit === 'Y' ? ' That ends the route.' : ''}`
      }
    }
    return
  }
  if (a.mode === 'find' || a.mode === 'contrast') {
    const point = readPoint(answer)
    const result = traceDecision(a, a.rule, point)
    if (a.mode === 'contrast') {
      const other = traceDecision(a, a.second, point)
      if (other.outcome === result.outcome)
        return `Both trees choose ${result.outcome}. Change an input so a difference in the rules can affect the final label.`
      return
    }
    if (a.total !== undefined && point[0] + point[1] !== a.total)
      return `Your values total ${point[0] + point[1]}. Keep their total at ${a.total} while moving units between the sliders.`
    if (result.outcome !== a.target) {
      const { order, cuts } = decisions(a.rule)
      const k = result.path === 'Y' || a.leaves[order[0]] === a.target ? order[0] : order[1]
      return `${a.features[k]} is ${point[k]} and the cutoff is ${cuts[k]}. You reach ${result.outcome}. Which way should that test go to reach ${a.target}?`
    }
    return
  }
  const difference = firstDifference(a, answer)
  if (difference) {
    const { expected, found, point } = difference
    return `At ${pointLabel(a, point)} your tree chooses ${found.outcome}. The rule calls for ${expected.outcome}. Follow that case to the first branch where they differ.`
  }
}
export const decisionStart = (a: Decision) => a.starter
export const decisionExample = (a: Decision) => a.sample
export const readPoint = (s: string): Point => [Number(s.split(' ')[0]), Number(s.split(' ')[1])]
const validRule = (s: string) => /^[01] [1-6] [1-6]$/.test(s)
export function decisionDraft(a: Decision, s: string) {
  if (a.mode === 'predict') return ['', 'Y', 'N', 'NY', 'NN'].includes(s)
  if (a.mode === 'repair') {
    const initial = a.starter.split(' ')
    return (
      validRule(s) && s.split(' ').every((v, i) => !a.fields || a.fields.includes(i) || initial[i] === v)
    )
  }
  return /^[0-6] [0-6]$/.test(s)
}

export function decisionIssues(a: Decision) {
  const labels = [...a.features, ...a.leaves]
  if (
    !validRule(a.rule) ||
    labels.length !== 5 ||
    new Set(labels).size !== 5 ||
    labels.some((s) => !s.trim() || s.length > 12) ||
    !/^[0-6] [0-6]$/.test(a.probe.join(' ')) ||
    !['find', 'repair', 'contrast', 'predict'].includes(a.mode) ||
    (a.mode === 'contrast' && !validRule(a.second)) ||
    (a.mode === 'repair' && a.fields?.some((k) => ![0, 1, 2].includes(k))) ||
    (a.mode === 'predict' && a.starter !== '') ||
    !decisionDraft(a, a.starter)
  )
    return ['invalid decision tree']
  return decisionError(a, a.sample) ? ['tree outcome is unreachable'] : []
}
