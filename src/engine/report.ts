export const verdicts = ['Supported', 'Contradicted', 'Unverified'] as const
type Claim = {
  line: [string, string, string]
  clue: string
} & (
  | { status: 'Supported'; proof: string[] }
  | { status: 'Contradicted'; proof: string[]; fixes: string[] }
  | { status: 'Unverified'; source: number }
)
export type Report = {
  kind: 'report'
  sheet: string
  records: string[]
  claims: Claim[]
  sources: string[]
}
type Entry = { status: '' | (typeof verdicts)[number]; evidence: string; edit: string; source: number }
export type Sheet = { focus: number; items: Entry[] }
const emptyEntry = (): Entry => ({ status: '', evidence: '', edit: '', source: -1 })
export function reportStart(a: Report) {
  return JSON.stringify({ focus: 0, items: a.claims.map(emptyEntry) })
}
export function readReport(answer: string): Sheet {
  return JSON.parse(answer)
}
const order = (evidence: string) => [...evidence].sort().join('')
export function writeReport(answer: string, index: number, patch: Partial<Entry>) {
  const state = readReport(answer)
  state.focus = index
  state.items[index] = { ...state.items[index], ...patch }
  return JSON.stringify(state)
}
export function reportExample(a: Report) {
  return JSON.stringify({
    focus: 0,
    items: a.claims.map((c) => ({
      ...emptyEntry(),
      status: c.status,
      evidence: c.status === 'Unverified' ? '' : c.proof[0],
      edit: c.status === 'Contradicted' ? c.fixes[0] : '',
      source: c.status === 'Unverified' ? c.source : -1,
    })),
  })
}
export function revision(a: Report, sheet: Sheet, removed = '') {
  const citations = remainingEvidence(a, sheet, removed)
  return a.claims.flatMap((c, i) => {
    if (c.status === 'Unverified') return []
    if (!citations[i]) return [`Claim ${i + 1} needs more evidence.`]
    const [start, value, end] = c.line
    const replacement = c.status === 'Contradicted' ? c.fixes[0] : value
    return [`${start}${replacement}${end} [${citations[i]}]`]
  })
}

/** A completed check is the baseline. Prefer the learner's own citations
 * while they are all present. An open question (null) stays open. */
export function remainingEvidence(a: Report, sheet: Sheet, removed: string) {
  const available = (proof: string) => [...proof].every((c) => !removed.includes(c))
  return a.claims.map((claim, i) => {
    if (claim.status === 'Unverified') return null
    const cited = order(sheet.items[i].evidence)
    if (available(cited) && claim.proof.some((s) => order(s) === cited)) return cited
    return order(claim.proof.find(available) ?? '')
  })
}
const clean = (s: string) => s.toLowerCase().trim().replace(/\s+/g, ' ')
export function reportError(a: Report, answer: string) {
  const { items } = readReport(answer)
  for (const [i, c] of a.claims.entries()) {
    const item = items[i]
    const prefix = `Claim ${i + 1} ·`
    if (!item.status)
      return `${prefix} Decide whether the records support, contradict or leave this statement open.`
    if (item.status !== c.status) {
      const why =
        c.status === 'Unverified'
          ? 'Missing evidence leaves this open. It does not prove the opposite.'
          : item.status === 'Unverified'
            ? 'The records give enough information to decide.'
            : 'Read that detail again before relying on the report.'
      return `${prefix} ${why} ${c.clue}`
    }
    if (c.status === 'Unverified') {
      if (item.source !== c.source)
        return `${prefix} Which new source could settle this directly? ${c.clue}`
      continue
    }
    const evidence = order(item.evidence)
    if (!evidence) return `${prefix} Cite the record or records behind your decision.`
    if (!c.proof.some((proof) => order(proof) === evidence)) {
      const extra = [...evidence].find((letter) => !c.proof.some((proof) => proof.includes(letter)))
      if (extra) return `${prefix} ${extra} is not relevant to that detail. ${c.clue}`
      if (c.proof.some((proof) => [...proof].every((letter) => evidence.includes(letter))))
        return `${prefix} You have enough evidence. Remove redundant citations so that every record is needed.`
      return `${prefix} The evidence is incomplete. ${c.clue}`
    }
    if (c.status === 'Contradicted' && !c.fixes.some((value) => clean(value) === clean(item.edit)))
      return item.edit.trim()
        ? `${prefix} “${item.edit}” still conflicts with the records. ${c.clue}`
        : `${prefix} Replace “${c.line[1]}” with the detail supported by your evidence.`
  }
}

export const refLetter = (i: number) => String.fromCharCode(65 + i)
function validCitations(a: Report, s: string) {
  return (
    typeof s === 'string' &&
    s.length <= a.records.length &&
    new Set(s).size === s.length &&
    [...s].every((c) => a.records.some((_, i) => refLetter(i) === c))
  )
}
export function reportDraft(a: Report, s: string) {
  if (s.length > 2400) return false
  try {
    const { focus, items } = readReport(s)
    return (
      Number.isInteger(focus) &&
      focus >= 0 &&
      focus < a.claims.length &&
      Array.isArray(items) &&
      items.length === a.claims.length &&
      items.every(
        (row) =>
          (row.status === '' || verdicts.includes(row.status)) &&
          validCitations(a, row.evidence) &&
          typeof row.edit === 'string' &&
          row.edit.length <= 40 &&
          Number.isInteger(row.source) &&
          row.source >= -1 &&
          row.source < a.sources.length,
      )
    )
  } catch {
    return false
  }
}
export function reportIssues(a: Report) {
  const present = (s: string) => !!s.trim()
  const distinct = (list: string[], max: number) =>
    list.length >= 2 &&
    list.length <= max &&
    new Set(list.map(clean)).size === list.length &&
    list.every(present)
  if (
    !a.sheet.trim() ||
    !distinct(a.records, 6) ||
    !distinct(a.sources, 4) ||
    a.claims.length < 1 ||
    a.claims.length > 3
  )
    return ['invalid evidence sheet']
  for (const claim of a.claims) {
    if (
      claim.line.length !== 3 ||
      !present(claim.line[1]) ||
      !present(claim.clue) ||
      !verdicts.includes(claim.status)
    )
      return ['missing claim detail']
    if (claim.status === 'Unverified') {
      if (!Number.isInteger(claim.source) || !a.sources[claim.source])
        return ['missing follow-up source']
    } else {
      if (!claim.proof.length || !claim.proof.every((proof) => proof && validCitations(a, proof)))
        return ['unreachable citation']
      if (
        claim.proof.some((proof, i) =>
          claim.proof.some((other, j) => i !== j && [...other].every((c) => proof.includes(c))),
        )
      )
        return ['each proof needs a distinct minimal set of citations']
      if (
        claim.status === 'Contradicted' &&
        (!claim.fixes.length ||
          claim.fixes.some((v) => !present(v) || v.length > 40 || clean(v) === clean(claim.line[1])))
      )
        return ['invalid correction']
    }
  }
  const example = reportExample(a)
  return reportDraft(a, example) && !reportError(a, example) ? [] : ['invalid fact check']
}
