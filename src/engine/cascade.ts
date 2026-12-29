export const pigments = ['teal', 'indigo', 'maroon', 'navy'] as const
type Pigment = (typeof pigments)[number]
type Color = Pigment | 'ink'
type Line = { tag: 'p' | 'h1' | 'h2'; text: string; cls?: string; id?: string }
type Attributes = Omit<Line, 'text' | 'tag'> & { tag?: Line['tag'] | 'section' }
export type Cascade = {
  kind: 'cascade'
  group: string
  inside?: number
  rows: Line[]
  rules: string[]
} & (
  | { mode: 'edit'; starter: string; sample: string; goal: Color[]; suggestions?: string[] }
  | { mode: 'match' | 'predict' }
)
type Rule = { selector: string; parts: Attributes[]; color: Pigment; score: number[] }
const inks = ['ink', ...pigments]
const word = /^[a-z][a-z0-9-]*$/
function parseSelector(piece: string): Attributes | undefined {
  const found = /^(section|p|h1|h2)?([.#][a-z][a-z0-9-]*)?$/.exec(piece)
  if (!found || !piece) return
  const attr = found[2]
  return {
    tag: found[1] as Attributes['tag'],
    id: attr?.startsWith('#') ? attr.slice(1) : undefined,
    cls: attr?.startsWith('.') ? attr.slice(1) : undefined,
  }
}
// Parse before rendering. Only canonical selectors and named colours are
// emitted. One property, one origin, normal declarations and no layers.
export function rule(source: string): { value?: Rule; error?: string } {
  const syntax = { error: 'Use one colour rule like p { color: teal; }. Include both braces.' }
  if (source.length > 100) return syntax
  const parsed = /^([^{}]+)\{\s*color\s*:\s*([a-z]+)\s*;?\s*\}$/i.exec(source.trim())
  if (!parsed) return syntax
  const color = parsed[2].toLowerCase() as Pigment
  if (!pigments.includes(color))
    return { error: `Try one of the four colours in this lab · ${pigments.join(', ')}.` }
  const selector = parsed[1].trim().replace(/\s+/g, ' ')
  const parts: Attributes[] = []
  const score = [0, 0, 0]
  for (const piece of selector.split(' ')) {
    const attr = parseSelector(piece)
    if (!attr || parts.length === 2)
      return {
        error: 'Use a tag, .class, #id or a pair like p.new. Allow at most one space for a descendant.',
      }
    parts.push(attr)
    if (attr.id) score[0]++
    if (attr.cls) score[1]++
    if (attr.tag) score[2]++
  }
  return { value: { selector, parts, color, score } }
}
export function declaration({ selector, color }: Pick<Rule, 'selector' | 'color'>) {
  return `${selector} { color: ${color}; }`
}
const matches = (s: Attributes, line: Attributes) =>
  (!s.id || s.id === line.id) && (!s.cls || s.cls === line.cls) && (!s.tag || s.tag === line.tag)
function compare(a: Rule, b: Rule) {
  for (const [i, v] of a.score.entries()) if (v !== b.score[i]) return v - b.score[i]
  return 0
}
function strongest(rules: Rule[]) {
  let winner: Rule | undefined
  for (const candidate of rules) if (!winner || compare(candidate, winner) >= 0) winner = candidate
  return winner
}
export function styleSheet(a: Cascade, extra?: string) {
  const rules = (extra === undefined ? a.rules : [...a.rules, extra]).flatMap(
    (source) => rule(source).value ?? [],
  )
  const parent = { tag: 'section' as const, id: a.group }
  const inherited = strongest(rules.filter((r) => r.parts.length === 1 && matches(r.parts[0], parent)))
  const rows = a.rows.map((row, i) => {
    const inside = i < (a.inside ?? a.rows.length)
    const matched = rules.filter(({ parts: p }) =>
      p.length === 1 ? matches(p[0], row) : inside && matches(p[0], parent) && matches(p[1], row),
    )
    const own = strongest(matched)
    const winner = own ?? (inside ? inherited : undefined)
    return { matched, winner, inherited: !own && !!winner, color: winner?.color ?? ('ink' as Color) }
  })
  return { rules, rows }
}
export function pageLines(a: Cascade) {
  const lines = [`<section id="${a.group}">`]
  const closing = a.inside ?? a.rows.length
  a.rows.forEach(({ tag, text, cls, id }, i) => {
    if (i === closing) lines.push('</section>')
    lines.push(
      `${i < closing ? '  ' : ''}<${tag}${id ? ` id="${id}"` : ''}${cls ? ` class="${cls}"` : ''}>${text}</${tag}>`,
    )
  })
  if (closing === a.rows.length) lines.push('</section>')
  return lines.join('\n')
}
export function colorOptions(a: Cascade) {
  return a.rows.map((r) => ({ label: r.text, codes: ['?', ...inks], options: ['Predict…', ...inks] }))
}
export function cascadeStart(a: Cascade) {
  if (a.mode === 'edit') return a.starter
  return a.mode === 'match' ? '' : a.rows.map(() => '?').join(' ')
}
export function cascadeExample(a: Cascade) {
  if (a.mode === 'edit') return a.sample
  const { rows } = styleSheet(a)
  return a.mode === 'match'
    ? rows.flatMap((r, i) => (r.matched.length ? [i + 1] : [])).join('')
    : rows.map((r) => r.color).join(' ')
}
export function cascadeDraft(a: Cascade, s: string) {
  if (s.length > 100) return false
  if (a.mode === 'edit') return !/[\r\n]/.test(s)
  if (a.mode === 'match')
    return (
      new Set(s).size === s.length &&
      [...s].every((c) => /^[1-4]$/.test(c) && Number(c) <= a.rows.length)
    )
  const choices = s.split(' ')
  return choices.length === a.rows.length && choices.every((c) => c === '?' || inks.includes(c))
}
export function cascadeError(a: Cascade, s: string) {
  if (!cascadeDraft(a, s)) return 'Use the page controls or enter one short rule.'
  if (a.mode === 'edit' && rule(s).error) return rule(s).error
  const { rows } = styleSheet(a, a.mode === 'edit' ? s : undefined)
  for (const [i, row] of rows.entries()) {
    const text = a.rows[i].text
    if (a.mode === 'match') {
      if (s.includes(String(i + 1)) !== row.matched.length > 0)
        return `Look at ${text} again. Its tag and attributes ${row.matched.length ? 'match' : 'do not match'} the whole selector.`
      continue
    }
    const wanted = a.mode === 'edit' ? a.goal[i] : s.split(' ')[i]
    if (row.color !== wanted) {
      const why = row.winner
        ? `${row.inherited ? 'inherited from' : 'set by'} ${row.winner.selector}`
        : 'the page default'
      return `${text} is ${row.color}, ${why}. ${a.mode === 'edit' ? `The goal here is ${wanted}.` : 'Inspect the matching rules and compare their weights.'}`
    }
  }
}
export function cascadeIssues(a: Cascade) {
  const ids = [a.group, ...a.rows.flatMap((r) => r.id ?? [])]
  if (
    a.rows.length < 2 ||
    a.rows.length > 4 ||
    new Set(ids).size !== ids.length ||
    ids.some((i) => !word.test(i)) ||
    a.rows.some(
      (r) =>
        !r.text.trim() ||
        !['h1', 'h2', 'p'].includes(r.tag) ||
        (r.cls !== undefined && !word.test(r.cls)),
    ) ||
    new Set(a.rows.map((r) => r.text)).size !== a.rows.length ||
    (a.inside !== undefined && (!Number.isInteger(a.inside) || a.inside < 1 || a.inside > a.rows.length))
  )
    return ['Invalid example HTML']
  if (
    a.rules.some((s) => rule(s).error) ||
    a.rules.length > 4 ||
    (a.mode === 'match' && a.rules.length !== 1)
  )
    return ['Invalid colour rules']
  if (
    a.mode === 'edit' &&
    (a.goal.length !== a.rows.length ||
      !rule(a.starter).value ||
      a.suggestions?.some((name) => !rule(`${name} { color: teal; }`).value))
  )
    return ['Check the target colours and editable rule']
  if (!cascadeError(a, cascadeStart(a)) || cascadeError(a, cascadeExample(a)))
    return ['Check the starting style and worked example']
  return []
}
