import { type Heap, heapStep, blockName } from './heap'
import { type Deck, steps, program, validProgram, deckIssues } from './sequence'
type Pointer = 'p' | 'q'
type Name = 'x' | 'y'
type Cells = Record<Name, number> & Record<Pointer, Name>
export type Memory = Deck & { kind: 'memory' } & (
    | { mode: 'heap'; expect: string[]; together?: [string, string] }
    | { mode: 'cells'; start: Cells; goal: Partial<Cells> }
  )
export interface Diagram extends Heap {
  cells: Cells
  independent?: boolean
}
export function memoryStart(a: Memory) {
  return program(a.starter ?? [])
}
export function memoryExample(a: Memory) {
  return program(a.sample)
}
export function memoryDraft(a: Memory, answer: string) {
  return validProgram(a, answer)
}
function command(d: Diagram, code: string) {
  const { cells: c } = d
  const move = /^([pq]) = (&[xy]|[pq])$/.exec(code)
  if (move) {
    const p = move[1] as Pointer
    const dest = move[2].startsWith('&') ? (move[2][1] as Name) : c[move[2] as Pointer]
    c[p] = dest
    d.note = `${p} now points to ${dest}. Neither stored number changed.`
    return
  }
  const write = /^\*([pq]) = (\*[pq]|\d{1,2})$/.exec(code)
  if (write) {
    const p = write[1] as Pointer
    const dest = c[p]
    const n = write[2][0] === '*' ? c[c[write[2][1] as Pointer]] : Number(write[2])
    const before = c[dest]
    c[dest] = n
    d.note = `Follow ${p} to ${dest}. Its value changes from ${before} to ${n}.`
    return
  }
  d.error = 'Unknown instruction.'
}
export function runMemory(a: Memory, answer: string) {
  const d: Diagram = {
    refs: { p: null, q: null },
    blocks: [],
    output: [],
    cells: a.mode === 'cells' ? { ...a.start } : { p: 'x', q: 'y', x: 0, y: 0 },
    note:
      a.mode === 'heap'
        ? 'Start with two null pointers. This model assumes allocation succeeds.'
        : 'Follow each arrow from a pointer to the number it can reach.',
  }
  for (const [i, step] of steps(answer).entries()) {
    if (a.mode === 'heap') heapStep(d, step)
    else command(d, step)
    if (
      a.mode === 'heap' &&
      a.together &&
      d.refs.p !== null &&
      d.refs.q !== null &&
      d.refs.p !== d.refs.q
    ) {
      const p = d.blocks[d.refs.p],
        q = d.blocks[d.refs.q]
      if (p.live && q.live && p.text === a.together[0] && q.text === a.together[1]) d.independent = true
    }
    if (d.error) {
      d.error = `Step ${i + 1}. ${d.error}`
      break
    }
  }
  return d
}
export function memoryError(a: Memory, answer: string) {
  if (!memoryDraft(a, answer)) return `Choose up to ${a.limit} instructions from the panel.`
  const d = runMemory(a, answer)
  if (d.error) return d.error
  if (!answer) return 'Add an instruction. The diagram will update after each step.'
  if (a.mode === 'heap') {
    const first = a.expect.findIndex((s, i) => d.output[i] !== s)
    if (first !== -1)
      return d.output[first] === undefined
        ? `Still need print ${first + 1}. The goal is “${a.expect[first]}”.`
        : `Print ${first + 1} shows “${d.output[first]}”. The goal is “${a.expect[first]}”. Check when the bytes changed.`
    if (d.output.length > a.expect.length)
      return 'All requested labels appear, then an extra print. Keep just the requested output.'
    if (a.together && !d.independent)
      return `The output matches. Keep “${a.together[0]}” in p and “${a.together[1]}” in q at the same time, in separate live blocks.`
    const live = d.blocks.findIndex((b) => b.live)
    if (live >= 0)
      return `Block ${blockName(live)} is still allocated. Release every live block once after its final use.`
    return
  }
  for (const key of ['x', 'y', 'p', 'q'] as const) {
    const want = a.goal[key],
      got = d.cells[key]
    if (want === undefined || want === got) continue
    if (key === 'x' || key === 'y')
      return `${key} holds ${got} and should hold ${want}. Check which arrow you followed when writing a value.`
    return `${key} points to ${got}. The goal needs it to point to ${want}. Change the address stored in ${key}.`
  }
}
export function memoryIssues(a: Memory) {
  const errors = deckIssues(a)
  if (a.mode === 'heap') {
    if (!a.expect.length || !a.expect.every((s) => /^[A-Z]{1,5}$/.test(s)))
      errors.push('request a short label')
    if (a.commands.some((c) => runMemory(a, c).error?.includes('Unknown instruction')))
      errors.push('invalid heap command')
    return errors
  }
  if (
    !Object.keys(a.goal).length ||
    !Object.entries(a.goal).some(([k, v]) => a.start[k as keyof Cells] !== v)
  )
    errors.push('choose a changed memory state')
  for (const code of a.commands) if (runMemory(a, code).error) errors.push(`invalid command ${code}`)
  return errors
}
