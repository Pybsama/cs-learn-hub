import { type Deck, deckIssues, steps, program, validProgram } from './sequence'

type Setting = { name: string; initial: string }
export type Stop = [browser: 0 | 1, field: number, write?: string, fresh?: boolean]
export const scopes = ['local', 'session', 'shared'] as const
type Scope = (typeof scopes)[number]
export const labels: Record<Scope, string> = {
  local: 'This request',
  session: 'Browser session',
  shared: 'Shared row',
}
export const browsers = ['Mira', 'Jo'] as const
export type Visits = { kind: 'visits'; fields: Setting[] } & (
  | ({ mode: 'probe'; compare: [Scope, Scope] } & Deck)
  | { mode: 'place'; trips: Stop[]; starter: string; sample: string; expect: string[] }
  | { mode: 'predict'; trips: Stop[]; plan: string }
)

export function visitOptions(a: Visits) {
  return a.fields.map((f) => ({
    label: f.name,
    options: scopes.map((s) => labels[s]),
    codes: [...scopes],
  }))
}
export function stopsFromCommands(list: string[]): Stop[] {
  return list.map((command) => {
    const [who, , value] = command.split(' ')
    return [who === 'Mira' ? 0 : 1, 0, value]
  })
}
export function visitTrace(fields: Setting[], trips: Stop[], plan: string) {
  const stores = plan.split(' ') as Scope[]
  const defaults = fields.map((f) => f.initial)
  const sessions = [defaults.slice(), defaults.slice()]
  const shared = defaults.slice()
  const read = (owner: number, i: number) =>
    stores[i] === 'shared' ? shared[i] : stores[i] === 'session' ? sessions[owner][i] : defaults[i]
  return trips.map(([owner, i, write, fresh], index) => {
    if (fresh) sessions[owner] = defaults.slice()
    const before = read(owner, i)
    if (write !== undefined) {
      if (stores[i] === 'session') sessions[owner][i] = write
      if (stores[i] === 'shared') shared[i] = write
    }
    const next = browsers.map((_, client) => fields.map((_, j) => read(client, j)))
    return {
      number: index + 1,
      name: browsers[owner],
      store: stores[i],
      field: fields[i].name,
      fresh,
      write,
      reply: write ?? before,
      next,
    }
  })
}
export function compareVisits(a: Visits & { mode: 'probe' }, s: string) {
  const trips = stopsFromCommands(steps(s))
  const [left, right] = a.compare.map((scope) => visitTrace(a.fields, trips, scope))
  return left.map((r, i) => ({ ...r, other: right[i].reply }))
}
export function visitsStart(a: Visits) {
  return a.mode === 'place' ? a.starter : a.mode === 'probe' ? program(a.starter ?? []) : ''
}
export function visitsExample(a: Visits) {
  return a.mode === 'place'
    ? a.sample
    : a.mode === 'probe'
      ? program(a.sample)
      : visitTrace(a.fields, a.trips, a.plan)
          .filter((r) => !r.write)
          .map((r) => r.reply)
          .join(' ')
}
function validPlan(a: Visits, s: string) {
  const parts = s.split(' ')
  return parts.length === a.fields.length && parts.every((p) => scopes.some((k) => p === k))
}
export function visitsDraft(a: Visits, s: string) {
  return a.mode === 'probe'
    ? validProgram(a, s)
    : a.mode === 'place'
      ? validPlan(a, s)
      : s.length <= 100 && !/[\r\n]/.test(s)
}
export function visitsError(a: Visits, s: string) {
  if (!visitsDraft(a, s)) return 'Check the steps or use one storage choice per setting.'
  if (a.mode === 'probe') {
    const trial = compareVisits(a, s)
    if (!trial.some((r) => r.write))
      return 'Change a value first. Both systems begin with the same default.'
    if (!trial.some((r) => !r.write && r.other !== r.reply))
      return 'Both systems have given the same replies so far. Try a later read and notice whose browser is asking.'
    return
  }
  const reads = visitTrace(a.fields, a.trips, a.mode === 'place' ? s : a.plan).filter((r) => !r.write)
  const predicted = s
    .trim()
    .split(/[,\s]+/)
    .filter(Boolean)
  for (const [i, r] of reads.entries()) {
    const actual = a.mode === 'place' ? r.reply : predicted[i]
    const goal = a.mode === 'place' ? a.expect[i] : r.reply
    if (actual?.toLowerCase() !== goal?.toLowerCase())
      return `Request ${r.number} · ${r.name} reads ${r.field}. ${actual ? `You ${a.mode === 'place' ? 'returned' : 'predicted'} ${actual}.` : 'Add a reply here.'} We need ${goal}. ${labels[r.store]} ${r.store === 'session' ? 'keeps separate values until a new session begins.' : r.store === 'local' ? 'starts over on each visit.' : 'uses the same last write for both browsers.'}`
  }
  if (a.mode === 'predict' && predicted.length !== reads.length)
    return 'Include only the GET replies, in order.'
}
export function visitsIssues(a: Visits) {
  const word = (s: string) => /^[A-Za-z]{1,12}$/.test(s)
  if (
    a.fields.length < 1 ||
    a.fields.length > 3 ||
    new Set(a.fields.map((f) => f.name)).size !== a.fields.length ||
    a.fields.some((f) => !word(f.name) || !word(f.initial))
  )
    return ['Invalid storage fields']
  if (a.mode === 'probe') {
    if (
      a.fields.length !== 1 ||
      a.compare[0] === a.compare[1] ||
      !a.compare.every((s) => scopes.includes(s)) ||
      deckIssues(a).length ||
      a.commands.some((s) => !/^(Mira|Jo) (sets [A-Za-z]{1,12}|reads)$/.test(s))
    )
      return ['Invalid storage experiment']
  } else {
    const count = a.trips.filter((t) => !t[2]).length
    if (
      !count ||
      a.trips.length > 9 ||
      a.trips.some(
        ([owner, i, w]) => !browsers[owner] || !a.fields[i] || (w !== undefined && !word(w)),
      ) ||
      (a.mode === 'place'
        ? count !== a.expect.length || !validPlan(a, a.starter) || !validPlan(a, a.sample)
        : !validPlan(a, a.plan))
    )
      return ['Invalid visit sequence']
  }
  if (!visitsError(a, visitsStart(a)) || visitsError(a, visitsExample(a)))
    return ['Check expected replies and starting state']
  return []
}
