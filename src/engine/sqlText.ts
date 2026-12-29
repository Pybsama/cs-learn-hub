import type { Query } from './query'

// Distinguish optional unfinished statements from the existing four menu settings.
// No text from this field enters a database or a JavaScript evaluator.
const marker = 'sql\n'
export const maxSQL = 320
export const asSQL = (source: string) => marker + source
export const sqlText = (draft: string) =>
  draft.startsWith(marker) ? draft.slice(marker.length) : undefined

export type Plan = { ok: true; plan: string } | { ok: false; error: string }
const problem = (error: string): Plan => ({ ok: false, error })
const reverse: Record<string, string> = { '<': '>', '>': '<', '<=': '>=', '>=': '<=', '=': '=' }
const comparisons = Object.keys(reverse)
const number = /^\d+$/

// This is a small grammar for the existing table activity, not a SQL runtime.
// Keep malformed numbers together so e.g. "5ORDER" cannot become two valid tokens.
export function parseSelect(a: Query, source: string): Plan {
  if (source.length > maxSQL) return problem(`Use at most ${maxSQL} characters.`)
  const { label, measure, table } = a
  const tokens =
    source.match(/[a-zA-Z_][a-zA-Z0-9_]*|[0-9][a-zA-Z0-9_.]*|<=|>=|==|=>|=<|!=|<>|[^ \t\r\n\f]/gu) ?? []
  let i = 0
  const peek = () => tokens[i]?.toLowerCase() ?? ''
  const take = (word: string) => {
    if (peek() !== word) return false
    i++
    return true
  }
  if (!take('select')) return problem('Start with SELECT and the columns you want to see.')
  const fields: string[] = []
  const star = take('*')
  if (!star) {
    do {
      if (!['id', label, measure].includes(peek()))
        return problem(
          `Choose a column from id, ${label} and ${measure}.${peek() && peek() !== 'from' ? ` Check “${tokens[i]}”.` : ''}`,
        )
      fields.push(peek())
      i++
    } while (take(','))
  }
  if (['id', label, measure].includes(peek()))
    return problem('Put a comma between the names of two columns.')
  const select = fields.join(',')
  const projection =
    star || select === `id,${label},${measure}`
      ? 'all'
      : select === label
        ? 'name'
        : select === `${label},${measure}`
          ? 'pair'
          : undefined
  if (!projection) return problem(`This lab can show *, ${label}, or ${label} followed by ${measure}.`)
  if (!take('from') || !take(table))
    return problem(`Use FROM ${table} after the columns. That is the table in this activity.`)
  let op = '*'
  let bound = a.starter.split(' ')[2]
  if (take('where')) {
    const left = peek()
    if (left !== measure && !number.test(left))
      return problem(`After WHERE compare ${measure} with a whole number.`)
    i++
    const compare = peek()
    if (compare === '=>' || compare === '=<')
      return problem(`Write ${compare === '=>' ? '>=' : '<='} with the equals sign second.`)
    if (!comparisons.includes(compare)) return problem('Use one comparison here. Try =, <, <=, > or >=.')
    i++
    const right = peek()
    if (left !== measure && right !== measure)
      return problem(`Compare the number with ${measure} after the operator.`)
    const value = left === measure ? right : left
    if (!number.test(value) || Number(value) > 10)
      return problem('Choose a whole number from 0 to 10 here. Leave a space before the next word.')
    i++
    op = left === measure ? compare : reverse[compare]
    bound = String(Number(value))
  }
  let order = 'none'
  if (take('order')) {
    if (!take('by')) return problem('Use ORDER BY before the sort columns.')
    const keys: string[] = []
    do {
      const column = peek()
      if (!['id', label, measure].includes(column))
        return problem(`Choose a sort column from id, ${label} and ${measure}.`)
      i++
      const descending = take('desc')
      if (!descending) take('asc')
      keys.push(`${column} ${descending ? 'desc' : 'asc'}`)
    } while (take(','))
    const sorts = new Map([
      ['id asc', 'id'],
      [`${label} asc`, 'az'],
      [`${label} desc`, 'za'],
      [`${measure} asc`, 'low'],
      [`${measure} desc`, 'high'],
      [`${measure} asc,${label} asc`, 'lowAz'],
      [`${measure} desc,${label} asc`, 'highAz'],
    ])
    const code = sorts.get(keys.join(','))
    if (!code)
      return problem(
        `This lab sorts on ${label} or ${measure}, or on id in ascending order. For a second key, put ${measure} first and ${label} ASC second.`,
      )
    order = code
    if (peek() === 'where')
      return problem('Put WHERE before ORDER BY so the rows are filtered before sorting.')
  }
  if (take(';') && peek()) return problem('Use just one SELECT statement. Put any semicolon at the end.')
  if (peek())
    return problem(
      `Check “${tokens[i]}”. This lab supports SELECT, FROM, WHERE and ORDER BY, in that order.`,
    )
  return { ok: true, plan: [projection, op, bound, order].join(' ') }
}
