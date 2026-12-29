export type Growth = { kind: 'growth' } & (
  | { mode: 'arrange'; values: number[]; target: number; goal: 'scan' | 'swaps' | 'early' }
  | { mode: 'limit'; budget: number; metric: 'binary' | 'selection' | 'merge'; start: number }
  | { mode: 'plan'; n: number; queries: number }
  | { mode: 'batches'; n: number; queries: number; after: number }
)
// Count a key comparison as one probe. Worst-case merge needs at most n-1
// comparisons at a split. The recurrence covers uneven splits as well.
function mergeCost(n: number): number {
  if (n <= 1) return 0
  const left = Math.floor(n / 2)
  return n - 1 + mergeCost(left) + mergeCost(n - left)
}
export function counts(n: number, queries = 1) {
  if (
    !Number.isInteger(n) ||
    n < 1 ||
    n > 128 ||
    !Number.isInteger(queries) ||
    queries < 1 ||
    queries > 100
  )
    throw new Error('Choose a small positive row and workload.')
  const merge = mergeCost(n)
  const binary = Math.floor(Math.log2(n)) + 1
  return {
    binary,
    merge,
    selection: (n * (n - 1)) / 2,
    scan: n * queries,
    prepared: merge + binary * queries,
  }
}
export function measure(values: number[], target: number) {
  const row = values.slice()
  let swaps = 0,
    bubble = 0
  for (let end = row.length - 1; end > 0; end--) {
    let moved = false
    for (let i = 0; i < end; i++) {
      bubble++
      if (row[i] > row[i + 1]) {
        moved = true
        swaps++
        ;[row[i], row[i + 1]] = [row[i + 1], row[i]]
      }
    }
    if (!moved) break
  }
  const index = values.indexOf(target)
  return {
    scan: index === -1 ? values.length : index + 1,
    bubble,
    swaps,
    selection: (values.length * (values.length - 1)) / 2,
  }
}
export function growthStart(a: Growth) {
  return a.mode === 'limit' ? String(a.start) : ''
}
function batchCosts(a: Extract<Growth, { mode: 'batches' }>) {
  return [a.queries, a.after].map((q) => {
    const { merge, scan, prepared } = counts(a.n, q)
    return { q, merge, scan, prepared, saving: Math.max(0, scan - prepared) }
  })
}

export function growthExample(a: Growth) {
  switch (a.mode) {
    case 'arrange':
      if (a.goal === 'scan') return a.values.filter((v) => v !== a.target).join('') + a.target
      return a.values
        .slice()
        .sort((x, y) => (a.goal === 'early' ? x - y : y - x))
        .join('')
    case 'limit': {
      let n = 1
      while (n < 64 && counts(n + 1)[a.metric] <= a.budget) n++
      return String(n)
    }
    case 'batches': {
      const costs = batchCosts(a)
      return [
        ...costs.map((batch) => (batch.saving ? 'prepare' : 'scan')),
        costs[0].saving + costs[1].saving,
      ].join(' ')
    }
    case 'plan': {
      const { scan, prepared } = counts(a.n, a.queries)
      return (scan < prepared ? 'scan ' : 'prepare ') + Math.abs(scan - prepared)
    }
  }
}
export function growthDraft(a: Growth, answer: string) {
  if (a.mode === 'arrange')
    return (
      [...answer].every((c) => /^\d$/.test(c) && a.values.includes(Number(c))) &&
      new Set(answer).size === answer.length
    )
  if (a.mode === 'limit') return /^\d{1,2}$/.test(answer) && Number(answer) >= 1 && Number(answer) <= 64
  if (a.mode === 'batches') return !answer || /^(?:(?:scan|prepare|choose) ){2}\d{0,6}$/.test(answer)
  return !answer || /^(scan|prepare|choose) \d{0,6}$/.test(answer)
}
export function growthError(a: Growth, answer: string) {
  if (!growthDraft(a, answer)) return 'Use each available item once and stay inside the controls.'
  if (a.mode === 'arrange') {
    if (answer.length !== a.values.length) return 'Place each tile once to test the full row.'
    const stats = measure([...answer].map(Number), a.target)
    if (a.goal === 'scan' && stats.scan < answer.length)
      return `The scan finds ${a.target} after ${stats.scan} probes. How can it be made to look at every tile?`
    if (a.goal === 'swaps' && stats.swaps < stats.selection) {
      const i = [...answer].findIndex((c, k) => c < answer[k + 1])
      return `There are ${stats.swaps} swaps. ${answer[i]} and ${answer[i + 1]} are already in order. Try creating another out-of-order pair.`
    }
    if (a.goal === 'early' && stats.swaps)
      return 'The first pass makes a swap, so another pass may be needed. What arrangement starts with no misplaced neighbours?'
    return
  }
  if (a.mode === 'limit') {
    const n = Number(answer)
    const cost = counts(n)[a.metric]
    if (cost > a.budget)
      return `At length ${n} this needs ${cost} comparisons, above ${a.budget}. Reduce the length.`
    if (n < 64 && counts(n + 1)[a.metric] <= a.budget)
      return `Length ${n} fits, but so does ${n + 1}. Keep increasing until the next length would exceed the limit.`
    return
  }
  if (a.mode === 'batches') {
    const costs = batchCosts(a)
    const parts = answer.split(' ')
    for (const [i, c] of costs.entries()) {
      const which = i === 0 ? 'first' : 'second'
      const plan = parts[i]
      if (!plan || plan === 'choose') return `Choose a plan for the ${which} batch of ${c.q} searches.`
      if (plan === 'scan' && c.scan > c.prepared)
        return `Scans in the ${which} batch cost ${c.scan} comparisons. How many times would you need to sort these records for ${c.q} searches?`
      if (plan === 'prepare' && c.prepared > c.scan)
        return `The ${which} batch costs ${c.prepared} comparisons with a fresh sort. ${i === 1 ? 'An earlier sort cannot order the replacement records. ' : ''}Compare that with ${c.q} scans.`
    }
    if (!parts[2] || Number(parts[2]) !== costs[0].saving + costs[1].saving) {
      return `Both plans work. Measure the saving against ${a.queries + a.after} scans. Each fresh sort costs ${costs[0].merge} comparisons. Where you chose to scan, the saving is zero.`
    }
    return
  }
  const [strategy, saving] = answer.split(' ')
  if (!['scan', 'prepare'].includes(strategy))
    return 'Choose the strategy that costs fewer comparisons for the new workload.'
  const { merge, scan, binary, prepared } = counts(a.n, a.queries)
  const selected = strategy === 'scan' ? scan : prepared
  if (selected > Math.min(scan, prepared))
    return `That plan costs ${selected} comparisons. Compare it to the other plan. Remember the sort happens only once.`
  if (!saving || Number(saving) !== Math.abs(scan - prepared))
    return `The plan is right. Count ${a.queries} searches for both sides, with ${merge} for the sort once and ${binary} per binary search. Subtract the smaller total from the larger.`
}
export function growthIssues(a: Growth) {
  if (a.mode === 'arrange')
    return a.values.length < 3 ||
      a.values.length > 6 ||
      !a.values.includes(a.target) ||
      !growthDraft(a, a.values.join('')) ||
      !['scan', 'swaps', 'early'].includes(a.goal)
      ? ['use distinct digit tiles and a valid target']
      : []
  if (a.mode === 'limit')
    return !Number.isInteger(a.budget) ||
      a.budget < 1 ||
      !['binary', 'selection', 'merge'].includes(a.metric) ||
      counts(64)[a.metric] <= a.budget ||
      !growthDraft(a, String(a.start))
      ? ['choose a reachable limit below 64 items']
      : []
  if (a.mode === 'batches') {
    if (
      !Number.isInteger(a.n) ||
      a.n < 2 ||
      a.n > 128 ||
      [a.queries, a.after].some((q) => !Number.isInteger(q) || q < 1 || q > 100)
    )
      return ['choose two valid search workloads on a small row']
    const costs = batchCosts(a)
    if (!costs.some((c) => c.saving > 0) || !costs.some((c) => c.saving === 0))
      return ['choose workloads where the benefit of sorting changes']
    return []
  }
  if (a.mode !== 'plan' || a.queries < 2) return ['a workload needs at least two queries']
  const { scan, prepared } = counts(a.n, a.queries)
  return scan === prepared ? ['workload needs a clear winner'] : []
}
