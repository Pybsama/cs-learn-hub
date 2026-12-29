import { maxSQL, parseSelect, sqlText, type Plan } from './sqlText'

type Row = [number, string, number]
type Projection = 'all' | 'name' | 'pair'
export type Query = {
  kind: 'query'
  mode: 'edit' | 'predict'
  table: string
  label: string
  measure: string
  rows: Row[]
  starter: string
  sample: string
  columns: Projection
  ordered: boolean
  ids: number[]
  fields?: number[]
}
const operators = ['*', '=', '<', '<=', '>', '>=']
const columns = ['all', 'name', 'pair']
const orders = ['none', 'az', 'za', 'high', 'low', 'highAz', 'lowAz', 'id']
export function queryChoices(a: Query) {
  const { label: name, measure: n } = a
  return [
    { label: 'SELECT · columns', codes: columns, options: ['*', name, `${name}, ${n}`] },
    { label: `WHERE · ${n}`, codes: operators, options: ['All rows', ...operators.slice(1)] },
    { label: 'Compare with', codes: digits, options: digits },
    {
      label: 'ORDER BY · sort',
      codes: orders,
      options: [
        'No order',
        `${name} ASC`,
        `${name} DESC`,
        `${n} DESC`,
        `${n} ASC`,
        `${n} DESC, ${name} ASC`,
        `${n} ASC, ${name} ASC`,
        'id ASC',
      ],
    },
  ]
}
const digits = Array.from({ length: 11 }, (_, i) => String(i))
function matches(op: string, bound: number, n: number) {
  switch (op) {
    case '=':
      return n === bound
    case '<':
      return n < bound
    case '>':
      return n > bound
    case '>=':
      return n >= bound
    case '<=':
      return n <= bound
    default:
      return true
  }
}
function compare(order: string, [id, a, m]: Row, [other, b, n]: Row) {
  const alpha = a < b ? -1 : a > b ? 1 : 0
  switch (order) {
    case 'id':
      return id - other
    case 'az':
      return alpha
    case 'za':
      return -alpha
    case 'high':
      return n - m
    case 'low':
      return m - n
    case 'highAz':
      return n - m || alpha
    case 'lowAz':
      return m - n || alpha
    default:
      return 0
  }
}

export function runQuery(a: Query, plan: string) {
  const [select, op, bound, order] = plan.split(' ')
  const choices = queryChoices(a)
  const projection = choices[0].options[columns.indexOf(select)]
  const sort = choices[3].options[orders.indexOf(order)]
  const code = `${[`SELECT ${projection}`, `FROM ${a.table}`, ...(op === '*' ? [] : [`WHERE ${a.measure} ${op} ${bound}`]), ...(order === 'none' ? [] : [`ORDER BY ${sort}`])].join('\n')};`
  const filtered = a.rows.filter((row) => matches(op, Number(bound), row[2]))
  const kept = filtered.map((row) => row[0])
  const ordered = [...filtered].sort((x, y) => compare(order, x, y))
  const tie = ordered.find((row, i) => i > 0 && compare(order, ordered[i - 1], row) === 0)
  return {
    code,
    kept,
    tie,
    ids: ordered.map((row) => row[0]),
    columns: select === 'all' ? ['id', a.label, a.measure] : projection.split(', '),
    records: ordered.map((row) =>
      select === 'name' ? [row[1]] : select === 'pair' ? row.slice(1) : [...row],
    ),
  }
}
export function queryError(a: Query, answer: string) {
  if (!queryDraft(a, answer)) return 'Use each row at most once. Select a valid query option.'
  if (a.mode === 'predict') {
    const chosen = chosenIds(answer)
    if (!chosen.length) return 'Choose the matching rows in the order they would appear.'
    for (const [i, id] of chosen.entries()) {
      if (!a.ids.includes(id))
        return `${rowName(a, id)} does not pass WHERE. Test that row against the condition before sorting.`
      if (id !== a.ids[i])
        return `At position ${i + 1} you put ${rowName(a, id)}. We need ${rowName(a, a.ids[i])}. Check the next ORDER BY column if values tie.`
    }
    if (chosen.length < a.ids.length)
      return `Keep going. ${rowName(a, a.ids[chosen.length])} passes WHERE too. Which value puts it next?`
    return
  }
  const read = readQuery(a, answer)
  if (!read.ok) return read.error
  const [select, op, bound, order] = read.plan.split(' ')
  const result = runQuery(a, read.plan)
  for (const [id, name, n] of a.rows) {
    const expected = a.ids.includes(id)
    if (result.kept.includes(id) !== expected)
      return `${name} has ${n} ${a.measure}. This row should ${expected ? 'stay' : 'drop out'}. Check WHERE before changing the order.`
  }
  const [, target, test] = a.sample.split(' ')
  for (let n = 0; n <= 11; n++) {
    const keep = matches(target, Number(test), n)
    if (matches(op, Number(bound), n) !== keep)
      return `The displayed rows match. A new row with ${n} ${a.measure} should ${keep ? 'stay' : 'drop out'}. Adjust WHERE at that boundary.`
  }
  if (select !== a.columns)
    return `You selected ${result.columns.join(', ')}. Use SELECT to show just the requested columns. The other columns can still help filter and sort.`
  if (!a.ordered) return
  if (result.tie) {
    if (order === 'none')
      return 'The displayed order is not guaranteed without ORDER BY. Choose a sorting rule.'
    return `A tie at ${result.tie[2]} ${a.measure} leaves two rows in either order. Add a second sorting column to break the tie.`
  }
  const i = result.ids.findIndex((id, i) => id !== a.ids[i])
  if (i >= 0)
    return `At position ${i + 1} your query gives ${rowName(a, result.ids[i])}. We need ${rowName(a, a.ids[i])}. ASC starts with the smallest value and DESC with the largest.`
  const expectedOrder = a.sample.split(' ')[3]
  if (order !== expectedOrder) {
    if (['high', 'low'].includes(order) && expectedOrder === `${order}Az`)
      return 'The present rows have no tie. A future tie still needs a second column to guarantee alphabetical order.'
    return 'The visible order works by chance. With different values the sort would change. Follow the requested column and direction.'
  }
}
export const rowName = (a: Query, id: number) => a.rows.find((r) => r[0] === id)?.[1]
export const queryStart = (a: Query) => (a.mode === 'edit' ? a.starter : '')
export const queryExample = (a: Query) => a.sample
export const chosenIds = (s: string) => (s ? s.split(' ').map(Number) : [])
export function validOptions(
  choices: { codes: string[] }[],
  starter: string,
  s: string,
  fields?: number[],
) {
  const parts = s.split(' '),
    initial = starter.split(' ')
  return (
    parts.length === choices.length &&
    choices.every(
      ({ codes }, i) =>
        codes.includes(parts[i]) && (!fields || fields.includes(i) || parts[i] === initial[i]),
    )
  )
}
export function queryDraft(a: Query, s: string) {
  if (a.mode === 'edit') {
    const text = sqlText(s)
    return text === undefined
      ? validOptions(queryChoices(a), a.starter, s, a.fields)
      : text.length <= maxSQL
  }
  if (s.length > 30) return false
  const ids = chosenIds(s)
  return (
    ids.join(' ') === s &&
    new Set(ids).size === ids.length &&
    ids.every((id) => a.rows.some((r) => r[0] === id))
  )
}
export function readQuery(a: Query, draft: string): Plan {
  if (a.mode !== 'edit') return { ok: false, error: 'Choose rows in the table to make your prediction.' }
  const text = sqlText(draft)
  const result = text === undefined ? { ok: true as const, plan: draft } : parseSelect(a, text)
  if (!result.ok) return result
  if (validOptions(queryChoices(a), a.starter, result.plan, a.fields)) return result
  const original = a.starter.split(' ')
  const index = result.plan
    .split(' ')
    .findIndex((c, i) => c !== original[i] && a.fields && !a.fields.includes(i))
  if (index >= 0) {
    const clause = ['SELECT', 'WHERE', 'WHERE', 'ORDER BY'][index]
    return {
      ok: false,
      error: `Keep ${clause} as it was in the starter for this step. You can change ${a.fields?.includes(0) ? 'the shown columns and the order' : 'the filter'}.`,
    }
  }
  return { ok: false, error: 'Use one of the column, filter and sort combinations in the lab.' }
}
export const sqlName = (s: string) => /^[a-z][a-z_]{0,9}$/.test(s)
export function queryIssues(a: Query) {
  const keys = a.rows.map((r) => r[0])
  if (
    !['edit', 'predict'].includes(a.mode) ||
    ![a.table, a.label, a.measure].every(sqlName) ||
    new Set(['id', a.label, a.measure]).size !== 3 ||
    a.rows.length < 2 ||
    a.rows.length > 6 ||
    new Set(keys).size !== keys.length ||
    new Set(a.rows.map((r) => r[1])).size !== keys.length ||
    !a.rows.every(
      ([id, name, n]) =>
        Number.isInteger(id) &&
        id > 0 &&
        id <= 99 &&
        /^[A-Za-z]{1,8}$/.test(name) &&
        Number.isInteger(n) &&
        n >= 0 &&
        n <= 99,
    ) ||
    !a.ids.length ||
    new Set(a.ids).size !== a.ids.length ||
    !a.ids.every((id) => keys.includes(id)) ||
    !validOptions(queryChoices(a), a.starter, a.starter) ||
    sqlText(a.sample) !== undefined ||
    !queryDraft(a, a.sample) ||
    a.fields?.some((i) => !queryChoices(a)[i])
  )
    return ['invalid row query']
  const plan = a.mode === 'edit' ? a.sample : a.starter
  const result = runQuery(a, plan)
  if ((a.mode === 'predict' || a.ordered) && result.tie) return ['ambiguous sort']
  if (a.mode === 'predict' && (result.ids.join(' ') !== a.sample || plan.split(' ')[0] !== a.columns))
    return ['query and expected rows disagree']
  return queryError(a, a.sample) ? ['unreachable result'] : []
}
