import { validOptions, sqlName } from './query'
export type Related = {
  parent: string
  child: string
  link: string
  left: [number, string][]
  right: [number, string | null, number | null][]
}
export type Pair = [number, number | null]
export type Join = Related & {
  kind: 'join'
  sample: string
} & (
    | { mode: 'build'; starter: string; fields?: number[]; filter?: string; target: Pair[] }
    | { mode: 'pairs' }
    | { mode: 'trace'; starter: string; focus: number; filter?: string }
  )

export function joinChoices(a: Join) {
  const filter = a.mode !== 'pairs' && a.filter
  const choices = [
    { label: 'Keep rows with', codes: ['inner', 'left'], options: ['INNER JOIN', 'LEFT JOIN'] },
    { label: 'Match on', codes: ['id', 'link'], options: ['p.id = c.id', `p.id = c.${a.link}`] },
  ]
  if (filter)
    choices.push({
      label: `Keep only tag “${filter}”`,
      codes: ['all', 'on', 'where'],
      options: ['No condition', 'In ON', 'In WHERE'],
    })
  else choices.push({ label: 'Any tag', codes: ['all'], options: ['All tags'] })
  return choices
}
export function relatedRows(a: Related, plan: string, filter?: string) {
  const [join, on, place] = plan.split(' ')
  const pairs: Pair[] = []
  const left = [...a.left].sort(([x], [y]) => x - y)
  const right = [...a.right].sort(([x], [y]) => x - y)
  for (const [id] of left) {
    const matches = right.filter(
      ([key, tag, ref]) => id === (on === 'id' ? key : ref) && (place !== 'on' || tag === filter),
    )
    if (!matches.length && join === 'left' && place !== 'where') pairs.push([id, null])
    for (const [child, tag] of matches) if (place !== 'where' || tag === filter) pairs.push([id, child])
  }
  return pairs
}
export const parentName = (a: Related, id: number) => a.left.find((r) => r[0] === id)?.[1] ?? 'No link'
export const childTag = (a: Related, id: number | null) => a.right.find((r) => r[0] === id)?.[1] ?? null
export const joinClause = (a: Related, plan: string, filter?: string) => {
  const [join, on, place] = plan.split(' ')
  const tag = place === 'all' ? '' : `\n${place === 'where' ? 'WHERE' : 'AND'} c.tag = '${filter}'`
  return `FROM ${a.parent} AS p\n${join === 'left' ? 'LEFT' : 'INNER'} JOIN ${a.child} AS c\nON p.id = c.${on === 'id' ? 'id' : a.link}${tag}`
}
export function runJoin(a: Join, plan: string) {
  const filter = a.mode === 'pairs' ? undefined : a.filter
  const pairs = relatedRows(a, plan, filter)
  const rows = pairs.map(([p, c]) => [parentName(a, p), childTag(a, c)])
  const code = `SELECT p.name, c.tag\n${joinClause(a, plan, filter)}\nORDER BY p.id, c.id;`
  return { code, pairs, rows }
}

function buildError(a: Extract<Join, { mode: 'build' }>, answer: string) {
  const { pairs } = runJoin(a, answer)
  const [kind, link, filter] = answer.split(' ')
  const [goalJoin, goalKey, goalFilter] = a.sample.split(' ')
  const i = pairs.findIndex(([p, c], i) => p !== a.target[i]?.[0] || c !== a.target[i]?.[1])
  const at = i < 0 ? pairs.length : i
  const id = a.target[at]?.[0] ?? pairs[at]?.[0]
  const name = parentName(a, id)
  if (link !== goalKey)
    return `For ${name}, a matching c.id would just be a coincidence. The c.${a.link} column refers to a row in ${a.parent}. Compare it with p.id.`
  if (filter !== goalFilter) {
    if (filter === 'where' && goalFilter === 'on')
      return `WHERE removes the row for ${name} after matching. A condition in ON tests candidate matches first, so a left row can still be kept.`
    if (filter === 'all') {
      const tag = pairs.map(([, c]) => childTag(a, c)).find((tag) => tag && tag !== a.filter)
      return `You kept “${tag}”. Only “${a.filter}” should match. Decide whether to limit the matches or filter the finished result.`
    }
  }
  if (i < 0 && pairs.length === a.target.length) return
  if (kind !== goalJoin) {
    return goalJoin === 'left'
      ? `${name} has no matching right row. LEFT JOIN preserves the left row and fills the missing side with NULL.`
      : `${name} has a placeholder in your result. Use INNER JOIN when only matched pairs belong.`
  }
  return `Inspect ${name} at result row ${at + 1}. Check whether the tag condition belongs in ON or WHERE.`
}
export const joinStart = (a: Join) =>
  a.mode === 'pairs' ? a.right.map(() => '?').join(' ') : a.mode === 'build' ? a.starter : ''
export const joinExample = (a: Join) => a.sample
export function joinDraft(a: Join, answer: string) {
  if (answer.length > 40) return false
  if (a.mode === 'build') return validOptions(joinChoices(a), a.starter, answer, a.fields)
  const parts = answer.split(' ')
  if (a.mode === 'pairs')
    return (
      parts.length === a.right.length &&
      parts.every((v) => v === '?' || v === '-' || a.left.some(([id]) => v === String(id)))
    )
  return (
    ['', '-', '0'].includes(answer) ||
    (new Set(parts).size === parts.length &&
      parts.every((k) => a.right.some(([id]) => String(id) === k)))
  )
}
export function joinError(a: Join, answer: string) {
  if (!joinDraft(a, answer)) return 'Choose a valid match from the tables.'
  if (a.mode === 'build') return buildError(a, answer)
  if (a.mode === 'pairs') {
    const parts = answer.split(' ')
    for (const [i, [id, tag, ref]] of a.right.entries()) {
      const child = `${tag ?? 'Row'} (id ${id})`
      if (parts[i] === '?') return `${child} still needs a choice. Inspect its ${a.link} column.`
      if (ref === null) {
        if (parts[i] !== '-')
          return `${child} has NULL in ${a.link}. No parent is recorded for this row.`
      } else if (parts[i] !== String(ref)) {
        return `${child} points to ${a.link} ${ref}. Find that id in ${a.parent}. It belongs to ${parentName(a, ref)}.`
      }
    }
    return
  }
  if (!answer) return 'Choose every matching row, a single NULL placeholder or no rows.'
  const rows = runJoin(a, a.starter).pairs.filter(([id]) => id === a.focus)
  const name = parentName(a, a.focus)
  if (!rows.length)
    return answer === '-'
      ? undefined
      : `${name} has no matching rows. ${a.starter.startsWith('inner') ? 'INNER JOIN returns only matches.' : 'The final WHERE test excludes the missing value.'}`
  if (rows[0][1] === null)
    return answer === '0'
      ? undefined
      : `${name} has no match, so LEFT JOIN retains one row with NULL on the right.`
  const chosen = answer.split(' ')
  for (const [, id] of rows) {
    if (!chosen.includes(String(id)))
      return `The row tagged “${childTag(a, id)}” also points to ${name}. One parent can have several matches.`
  }
  const wrong = chosen.find((k) => !rows.some(([, id]) => String(id) === k))
  if (wrong) return `Row id ${wrong} does not satisfy the match for ${name}. Check both sides of ON.`
}
export function relatedIssues(a: Related) {
  const validId = (x: number) => Number.isInteger(x) && x > 0 && x <= 99
  const word = (x: string) => /^[A-Za-z]{1,8}$/.test(x)
  return [a.parent, a.child, a.link].every(sqlName) &&
    a.parent !== a.child &&
    !['id', 'tag'].includes(a.link) &&
    [a.left, a.right].every(
      (rows) =>
        rows.length >= 2 && rows.length <= 5 && new Set(rows.map((r) => r[0])).size === rows.length,
    ) &&
    a.left.every(([id, name]) => validId(id) && word(name)) &&
    a.right.every(
      ([id, tag, ref]) =>
        validId(id) && (tag === null || word(tag)) && (ref === null || a.left.some(([p]) => p === ref)),
    )
    ? []
    : ['invalid related tables or missing reference']
}
export function joinIssues(a: Join) {
  if (
    relatedIssues(a).length ||
    !a.sample ||
    !['pairs', 'trace', 'build'].includes(a.mode) ||
    a.right.some(([, tag]) => tag === null)
  )
    return ['invalid join data']
  if (a.mode !== 'pairs') {
    if (a.filter && !a.right.some((r) => r[1] === a.filter)) return ['missing tag for filter']
    if (!validOptions(joinChoices(a), a.starter, a.starter)) return ['unusable starting query']
    if (a.mode === 'trace' && !a.left.some((r) => r[0] === a.focus)) return ['missing parent to trace']
    if (
      a.mode === 'build' &&
      (a.sample.split(' ')[1] !== 'link' ||
        !a.target.length ||
        a.fields?.some((i) => !joinChoices(a)[i]))
    )
      return ['missing or unreachable join target']
  }
  return joinError(a, a.sample) ? ['unreachable join result'] : []
}
