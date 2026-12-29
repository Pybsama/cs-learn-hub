// A classroom index for numeric shelf labels. Entries are appended to a list.
export type Buckets = { kind: 'buckets'; keys: number[]; slots: number } & (
  | { mode: 'place' }
  | { mode: 'lookup'; target: number }
  | { mode: 'resize'; target: number; limit: number }
)
export function bucketsStart(a: Buckets) {
  return a.mode === 'resize' ? `${a.slots}:` : ''
}
export function chains(a: Buckets, answer?: string) {
  const rows = Array.from({ length: a.slots }, () => [] as number[])
  for (const [i, key] of a.keys.entries()) {
    const shelf = answer === undefined ? key % a.slots : Number(answer[i])
    rows[shelf]?.push(key)
  }
  return rows
}
type Resize = Extract<Buckets, { mode: 'resize' }>
export function tableSizes(a: Resize) {
  return Array.from({ length: 6 - a.slots }, (_, i) => i + a.slots)
}
// Changing the number of buckets invalidates every step of a previous lookup.
export function rebuilt(a: Resize, answer: string) {
  const [size, path = ''] = answer.split(':')
  const table: Buckets = {
    kind: 'buckets',
    mode: 'lookup',
    target: a.target,
    keys: a.keys,
    slots: Number(size) || a.slots,
  }
  return { table, path }
}
function smallest(a: Resize) {
  return tableSizes(a).find((slots) => chains({ ...a, slots }).every((row) => row.length <= a.limit))
}

export function lookup(a: Buckets, answer: string) {
  const index = answer ? Number(answer[0]) : -1
  const row = chains(a)[index] ?? []
  const position = answer.split('>').length - 1
  return { row, index, position, current: row[position] }
}
export function bucketsDraft(a: Buckets, answer: string): boolean {
  if (!answer) return true
  if (a.mode === 'resize') {
    if (!/^[2-5]:[^:]*$/.test(answer)) return false
    const { table, path } = rebuilt(a, answer)
    return table.slots >= a.slots && bucketsDraft(table, path)
  }
  if (a.mode === 'place')
    return (
      answer.length <= a.keys.length && [...answer].every((d) => /^\d$/.test(d) && Number(d) < a.slots)
    )
  if (!/^\d>*[+-]?$/.test(answer) || Number(answer[0]) >= a.slots) return false
  const { position, row } = lookup(a, answer)
  return position <= row.length
}
export function bucketsExample(a: Buckets): string {
  if (a.mode === 'resize') {
    const size = smallest(a)
    if (!size) return ''
    const { table } = rebuilt(a, String(size))
    return `${size}:${bucketsExample(table)}`
  }
  if (a.mode === 'place') return a.keys.map((key) => key % a.slots).join('')
  const id = a.target % a.slots
  const row = chains(a)[id]
  const i = row.indexOf(a.target)
  return String(id) + '>'.repeat(i === -1 ? row.length : i) + (i === -1 ? '-' : '+')
}
export function bucketsError(a: Buckets, answer: string): string | undefined {
  if (!bucketsDraft(a, answer)) return 'Select an available bucket and follow its links.'
  if (a.mode === 'resize') {
    if (!answer)
      return 'Choose a number of buckets first. Compare the length of the longest chain in each table.'
    const { table, path } = rebuilt(a, answer)
    const rows = chains(table)
    const long = rows.findIndex((row) => row.length > a.limit)
    if (long >= 0)
      return `Bucket ${long} has ${rows[long].length} keys. Finding the last could take more than ${a.limit} ${a.limit === 1 ? 'comparison' : 'comparisons'}. Try a different size.`
    if (table.slots !== smallest(a))
      return 'Every chain fits. Can a smaller table meet the same limit? Recheck every bucket when you resize.'
    return bucketsError(table, path)
  }
  if (a.mode === 'place') {
    const diff = a.keys.findIndex((key, i) => Number(answer[i]) !== key % a.slots)
    if (diff === -1) return
    const key = a.keys[diff]
    if (answer[diff] === undefined)
      return `Place key ${key} next. Divide by the number of buckets and keep the remainder.`
    return `Key ${key} went to bucket ${answer[diff]}. Subtract ${Math.floor(key / a.slots) * a.slots} from ${key} to find the remainder. A second key may use the same bucket.`
  }
  if (!answer) return `Choose the bucket for ${a.target} first.`
  const { index, row, position, current } = lookup(a, answer)
  if (index !== a.target % a.slots)
    return `You opened bucket ${index}. First take the remainder of ${a.target} divided by ${a.slots}. A different bucket cannot answer this lookup.`
  if (row.slice(0, position).includes(a.target))
    return 'You passed the exact match. Stop as soon as both keys agree.'
  if (answer.endsWith('+')) {
    if (current === undefined)
      return 'This link is empty. Look for the exact key before claiming a match.'
    return current === a.target
      ? undefined
      : `The current key is ${current}, but you need ${a.target}. A shared bucket does not make the keys equal.`
  }
  if (answer.endsWith('-'))
    return current === undefined
      ? undefined
      : 'The chain has not ended. Compare the current key first, then follow the next link on a miss.'
  return 'Report a match at the full key, or absence at the end of the chain.'
}
export function bucketsIssues(a: Buckets) {
  if (!Number.isInteger(a.slots) || a.slots < 2 || a.slots > 5) return ['use 2 to 5 buckets']
  if (
    !['lookup', 'place', 'resize'].includes(a.mode) ||
    !a.keys.length ||
    a.keys.length > 6 ||
    new Set(a.keys).size !== a.keys.length ||
    ![...a.keys, ...(a.mode !== 'place' ? [a.target] : [])].every(
      (v) => Number.isInteger(v) && v >= 0 && v < 100,
    )
  )
    return ['use distinct small numeric keys']
  if (a.mode === 'resize') {
    const size = smallest(a)
    if (!Number.isInteger(a.limit) || a.limit < 1 || size === undefined || size === a.slots)
      return ['require a reachable chain budget that rules out the smallest table']
  }
  return []
}
