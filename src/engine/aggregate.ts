import {
  type Related,
  type Pair,
  relatedRows,
  parentName,
  childTag,
  joinClause,
  relatedIssues,
} from './join'
import { validOptions } from './query'

type Result = (string | number)[][]
export type Aggregate = Related & {
  kind: 'aggregate'
  mode: 'edit' | 'predict'
  starter: string
  sample: string
  fields?: number[]
  goal: Result
}
export const aggregateChoices = [
  { label: 'Join', codes: ['left', 'inner'], options: ['LEFT JOIN', 'INNER JOIN'] },
  { label: 'Group by', codes: ['id', 'name', 'all'], options: ['p.id, p.name', 'p.name', 'One total'] },
  {
    label: 'Count',
    codes: ['star', 'match', 'tag', 'unique'],
    options: ['COUNT(*)', 'COUNT(c.id)', 'COUNT(c.tag)', 'COUNT(DISTINCT c.tag)'],
  },
  {
    label: 'HAVING · keep groups',
    codes: ['any', 'empty', 'one', 'many'],
    options: ['All groups', '= 0', '= 1', '>= 2'],
  },
]

function describe(a: Aggregate, pairs: Pair[], key: string, count: string, by: string, having: string) {
  const seen = new Set<string>()
  const contributions = pairs.map(([, cid]) => {
    if (count === 'star') return true
    if (count === 'match') return cid !== null
    const tag = childTag(a, cid)
    if (tag === null || (count === 'unique' && seen.has(tag))) return false
    seen.add(tag)
    return true
  })
  const n = contributions.filter(Boolean).length
  const name = by === 'all' ? 'All records' : parentName(a, pairs[0][0])
  const label = by === 'id' ? `${name} · ${key}` : name
  const row = by === 'all' ? [n] : by === 'id' ? [Number(key), name, n] : [name, n]
  const retained =
    having === 'any' || (having === 'many' ? n >= 2 : having === 'empty' ? n === 0 : n === 1)
  return { name, label, n, pairs, row, contributions, retained }
}
export function runAggregate(a: Aggregate, plan: string) {
  const [join, by, count, having] = plan.split(' ')
  const choices = aggregateChoices.map((c, i) => c.options[c.codes.indexOf(plan.split(' ')[i])])
  const joinPlan = `${join} link all`
  const joined = relatedRows(a, joinPlan)
  const bins = new Map<string, Pair[]>()
  if (by === 'all') bins.set('*', [])
  for (const pair of joined) {
    const key = by === 'all' ? '*' : by === 'id' ? String(pair[0]) : parentName(a, pair[0])
    const bucket = bins.get(key) ?? []
    bucket.push(pair)
    bins.set(key, bucket)
  }
  const keys = [...bins.keys()]
  if (by === 'name') keys.sort()
  const groups = keys.map((k) => describe(a, bins.get(k) ?? [], k, count, by, having))
  const rows = groups.filter((g) => g.retained).map((g) => g.row)
  const columns = by === 'all' ? ['n'] : by === 'id' ? ['id', 'name', 'n'] : ['name', 'n']
  const code = `${[
    `SELECT ${by === 'all' ? '' : `${choices[1]}, `}${choices[2]} AS n`,
    joinClause(a, joinPlan),
    ...(by === 'all' ? [] : [`GROUP BY ${choices[1]}`]),
    ...(having === 'any' ? [] : [`HAVING ${choices[2]} ${choices[3]}`]),
    ...(by === 'all' ? [] : [`ORDER BY p.${by}`]),
  ].join('\n')};`
  return { columns, rows, groups, code, joined }
}
export function aggregateError(a: Aggregate, answer: string) {
  if (!aggregateDraft(a, answer)) return 'Choose one option for each setting.'
  if (a.mode === 'predict') {
    const parts = answer.split(' ')
    for (const [i, g] of runAggregate(a, a.starter).groups.entries()) {
      if (parts[i] === '?')
        return `Predict the count for ${g.label}. Choose Omitted only when the group fails HAVING.`
      if (!g.retained) {
        if (parts[i] !== '-') return `${g.label} counts ${g.n}, but HAVING leaves that entire group out.`
      } else if (parts[i] !== String(g.n)) {
        const skipped = g.pairs.length - g.n
        return `${g.label} contributes ${g.n}. Of ${g.pairs.length} joined rows, ${skipped} are skipped by this COUNT. Inspect which values the function uses.`
      }
    }
    return
  }
  const [join, by, count, having] = answer.split(' ')
  const [expectedJoin, expectedBy, expectedCount, expectedHaving] = a.sample.split(' ')
  const result = runAggregate(a, answer)
  if (JSON.stringify(result.rows) === JSON.stringify(a.goal)) return
  if (join !== expectedJoin) {
    const empty = a.left.find(([id]) => !a.right.some((r) => r[2] === id))
    if (empty && (expectedHaving === 'any' || expectedHaving === 'empty'))
      return expectedJoin === 'left'
        ? `${empty[1]} is absent. Use LEFT JOIN to preserve an empty group before counting.`
        : `${empty[1]} has no matches. INNER JOIN includes only parents with matches.`
  }
  if (by !== expectedBy)
    return expectedBy === 'id'
      ? 'Group by the parent id and name. Equal names may belong to different records.'
      : expectedBy === 'all'
        ? 'A single total needs no grouping columns.'
        : 'Group by name to combine different IDs with the same name.'
  // Compare the same joined records. A different join can remove an earlier
  // group, so its array index in the sample need not identify the same parent.
  const goal = runAggregate(a, `${join} ${by} ${expectedCount} ${expectedHaving}`)
  const off = result.groups.findIndex((g, i) => g.n !== goal.groups[i]?.n)
  if (off >= 0 && count !== expectedCount) {
    const group = result.groups[off]
    const expected = goal.groups[off]
    const where = group.contributions.findIndex((included, i) => included !== expected.contributions[i])
    const [, child] = group.pairs[where]
    const tag = childTag(a, child)
    const prefix = `${group.name} has ${group.n} here. We need ${expected.n}.`
    if (child === null)
      return `${prefix} COUNT(*) includes a placeholder from the join. It has no matching ${a.child} row. Which column is NULL there?`
    if (tag === null)
      return `${prefix} Row ${child} has an ID but no tag. COUNT(c.tag) skips its NULL. Should this record add to the total?`
    const earlier = group.pairs.find(([, cid]) => childTag(a, cid) === tag)?.[1]
    return `${prefix} Row ${child} repeats “${tag}” from row ${earlier}. DISTINCT counts that tag once. Should both records contribute?`
  }
  if (having !== expectedHaving)
    return 'Check HAVING. It keeps or drops whole groups based on the count after grouping.'
  return 'Compare the group labels and counts with the requested result.'
}
export function countChoices(a: Aggregate) {
  const values = Array.from({ length: a.right.length + a.left.length + 1 }, (_, i) => String(i))
  return runAggregate(a, a.starter).groups.map((g) => ({
    label: g.label,
    options: ['Choose', 'Omitted', ...values],
    codes: ['?', '-', ...values],
  }))
}
export function aggregateDraft(a: Aggregate, s: string) {
  if (a.mode === 'edit') return validOptions(aggregateChoices, a.starter, s, a.fields)
  return validOptions(countChoices(a), '', s)
}
export const aggregateExample = (a: Aggregate) => a.sample
export const aggregateStart = (a: Aggregate) =>
  a.mode === 'edit'
    ? a.starter
    : countChoices(a)
        .map(() => '?')
        .join(' ')
export function aggregateIssues(a: Aggregate) {
  if (
    relatedIssues(a).length ||
    !['edit', 'predict'].includes(a.mode) ||
    !a.sample ||
    !a.goal.length ||
    !validOptions(aggregateChoices, a.starter, a.starter) ||
    a.fields?.some((i) => !aggregateChoices[i]) ||
    !aggregateDraft(a, a.sample)
  )
    return ['invalid aggregate settings']
  const result = runAggregate(a, a.mode === 'edit' ? a.sample : a.starter)
  if (JSON.stringify(result.rows) !== JSON.stringify(a.goal) || aggregateError(a, a.sample))
    return ['unreachable grouped result']
  return []
}
