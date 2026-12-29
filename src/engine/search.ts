export interface Search {
  kind: 'search'
  order: 'sorted' | 'mixed'
  method: 'free' | 'scan' | 'middle'
  values: number[]
  target: number
  budget: number
  occurrence?: 'first'
}
export function searchStart(_a: Search) {
  return ''
}
export function searchDraft(a: Search, answer: string) {
  if (answer.length > 50 || !/^([0-8] )*([0-8]|found|absent)?$/.test(answer) || answer.trim() !== answer)
    return false
  const list = answer.split(' ').filter((s) => /^\d$/.test(s))
  return list.every((s) => Number(s) < a.values.length) && new Set(list).size === list.length
}
export function probeList(answer: string) {
  return answer
    .split(' ')
    .filter((s) => /^\d$/.test(s))
    .map(Number)
}
function middle(row: number[]) {
  return row[Math.floor((row.length - 1) / 2)]
}
export function probes(a: Search, answer: string) {
  let possible = a.values.map((_, i) => i)
  const opened = probeList(answer)
  let issue = '',
    note = 'Open a locker to see its number.'
  const first = a.occurrence === 'first'
  // A match is a candidate until the sorted range to its left is empty.
  let hit: number | undefined
  for (const [turn, index] of opened.entries()) {
    if (!possible.length) {
      if (!issue)
        issue = `The first ${turn} ${turn === 1 ? 'probe was' : 'probes were'} enough. Undo the extra probes after the answer was settled.`
      break
    }
    const desired = a.method === 'scan' ? turn : middle(possible)
    if (a.method !== 'free' && !issue && desired !== index)
      issue = `On probe ${turn + 1} you opened ${index}. ${a.method === 'scan' ? `A left-to-right scan visits ${desired} next.` : `The lower middle of ${possible[0]} through ${possible.at(-1)} is ${desired}.`}`
    const value = a.values[index]
    if (value === a.target) {
      hit = Math.min(hit ?? index, index)
      possible = first ? possible.filter((i) => i < index) : []
      note = first
        ? `Locker ${hit} is the earliest match seen so far.`
        : `Locker ${index} holds ${value}. That is a match.`
    } else if (a.order === 'mixed') {
      possible = possible.filter((i) => i !== index)
      note = `${value} is a miss. With no order, only this locker is ruled out.`
    } else {
      const up = value < a.target
      possible = possible.filter((i) => (up ? i > index : i < index))
      note =
        value +
        (up
          ? ' is smaller. Rule out this locker and all to its left.'
          : ' is larger. Rule out this locker and all to its right.')
    }
  }
  const found = hit !== undefined && !possible.length
  if (first && found) note = `Locker ${hit} is the first ${a.target}. No earlier position can hold it.`
  return {
    possible,
    opened,
    found,
    hit,
    issue,
    note,
    verdict: answer.split(' ').find((s) => s === 'found' || s === 'absent'),
  }
}
export function searchExample(a: Search) {
  const history: number[] = []
  for (let step = 0; step <= a.values.length; step++) {
    const state = probes(a, history.join(' '))
    if (state.found || !state.possible.length)
      return history.join(' ') + (state.found ? ' found' : ' absent')
    history.push(
      a.method === 'scan' ? step : a.order === 'mixed' ? state.possible[0] : middle(state.possible),
    )
  }
  return ''
}
export function searchError(a: Search, answer: string) {
  if (!searchDraft(a, answer)) return 'Open each locker at most once.'
  const { issue, possible, opened, found, hit, verdict } = probes(a, answer)
  if (issue) return issue
  if (opened.length > a.budget)
    return `You used ${opened.length} probes. The budget is ${a.budget}. Undo a probe and try dividing the remaining range more evenly.`
  if (!opened.length) return 'Open a locker first. You need evidence before you can draw a conclusion.'
  if (!verdict) return 'Choose Found or Absent to report what the probes show.'
  if (verdict === 'found' && hit !== undefined && !found)
    return `Locker ${hit} is a match. Locker ${possible.at(-1)} could still hold an earlier ${a.target}. Check the boundary to the left.`
  if (verdict === 'found' && !found)
    return `No open locker contains ${a.target}. A match needs a locker showing that value.`
  if (verdict === 'absent' && hit !== undefined)
    return `One open locker shows ${a.target}. A single match is enough to prove it is here.`
  if (verdict === 'absent' && possible.length)
    return `Locker ${possible[0]} is still possible. ${a.order === 'mixed' ? 'An unopened locker could hold the target anywhere in this mixed row.' : 'Use another comparison to narrow the range.'}`
}
export function searchIssues(a: Search) {
  const issues = []
  if (
    a.values.length < 3 ||
    a.values.length > 8 ||
    ![...a.values, a.target].every((v) => Number.isInteger(v) && v >= 0 && v <= 99)
  )
    issues.push('use 3 to 8 two-digit lockers')
  if (a.order === 'sorted' && a.values.some((v, i) => i && a.values[i - 1] > v))
    issues.push('the sorted row is out of order')
  if (a.occurrence !== undefined && (a.occurrence !== 'first' || a.order !== 'sorted'))
    issues.push('first-match comparisons need a sorted row')
  if (
    !['sorted', 'mixed'].includes(a.order) ||
    !['scan', 'middle', 'free'].includes(a.method) ||
    (a.method === 'middle' && a.order !== 'sorted')
  )
    issues.push('halving requires a sorted row')
  if (
    !Number.isInteger(a.budget) ||
    a.budget < 1 ||
    a.budget > a.values.length ||
    probeList(searchExample(a)).length > a.budget
  )
    issues.push('the search example needs a different probe budget')
  return issues
}
