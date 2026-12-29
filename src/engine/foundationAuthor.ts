import { type Rule, levels, symbols, compare, stepsOf } from './rules'
import { type Route, blockLabels, dockCells, tokens, traceRoute } from './blocks'

// Only author previews and the course checks need to validate the block trays and rules.
export function routeIssues(a: Route) {
  const invalid: string[] = []
  if (
    ![a.origin, a.goal, ...a.reefs].every((c) => dockCells.includes(c)) ||
    a.reefs.includes(a.origin) ||
    a.reefs.includes(a.goal)
  )
    invalid.push('invalid dock coordinates')
  if (
    !['build', 'predict', 'trace'].includes(a.mode) ||
    !['tap', 'bell'].includes(a.trigger) ||
    !a.blocks.every((b) => Object.hasOwn(blockLabels, b)) ||
    new Set(a.blocks).size !== a.blocks.length ||
    !Number.isInteger(a.limit) ||
    a.limit < 1 ||
    a.limit > 10
  )
    invalid.push('invalid block tray')
  const trip = traceRoute(a, a.sample)
  const event = tokens(a.sample)[0]
  const idle =
    a.mode === 'predict' &&
    a.chooseTrigger &&
    a.origin === a.goal &&
    (event === 'tap' || event === 'bell') &&
    event !== a.trigger &&
    traceRoute({ ...a, trigger: event }, a.sample).ran
  if (!trip.ok && !idle) invalid.push(`sample route is unreachable. ${trip.message}`)
  return invalid
}

export function ruleExample(a: Rule) {
  return a.mode === 'design'
    ? `${a.op} ${a.cutoff}`
    : stepsOf(a)
        .map((step) => (step.active ? '1' : '0'))
        .join('')
}
export function ruleIssues(a: Rule) {
  const valid =
    symbols.includes(a.op) &&
    levels.includes(a.cutoff) &&
    levels.includes(a.initial) &&
    [a.input, a.yes, a.no].every((v) => typeof v === 'string' && v.trim()) &&
    a.yes !== a.no
  if (!valid) return ['invalid comparison']
  if (a.mode === 'design') {
    if (new Set(levels.map((value) => compare(value, a.op, a.cutoff))).size < 2)
      return ['the rule should take both branches']
  } else if (
    a.mode !== 'trace' ||
    a.changes.length < 2 ||
    a.changes.length > 5 ||
    !stepsOf(a).every((s) => levels.includes(s.value))
  )
    return ['invalid trace values']
  return []
}
