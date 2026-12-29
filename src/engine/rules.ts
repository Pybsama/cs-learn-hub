export const symbols = ['<', '<=', '==', '>=', '>'] as const
export const meanings = ['below', 'at most', 'exactly', 'at least', 'above']
type Op = (typeof symbols)[number]
export interface Rule {
  kind: 'rule'
  mode: 'design' | 'trace'
  input: string
  yes: string
  no: string
  op: Op
  cutoff: number
  initial: number
  changes: number[]
}
export const levels = Array.from({ length: 9 }, (_, i) => i)
export function compare(value: number, op: Op, threshold: number) {
  switch (op) {
    case '<':
      return value < threshold
    case '<=':
      return value <= threshold
    case '==':
      return value === threshold
    case '>=':
      return value >= threshold
    case '>':
      return value > threshold
  }
}
export function parts(answer: string) {
  const [op, num] = answer.split(' ')
  if (
    !symbols.includes(op as Op) ||
    !/^\d$/.test(num) ||
    !levels.includes(Number(num)) ||
    answer !== `${op} ${num}`
  )
    return
  return { op: op as Op, num: Number(num) }
}
export function stepsOf(a: Rule) {
  let value = a.initial
  return a.changes.map((change) => {
    const before = value
    value += change
    return { change, before, value, active: compare(value, a.op, a.cutoff) }
  })
}
export function ruleError(a: Rule, answer: string) {
  if (a.mode === 'design') {
    const rule = parts(answer)
    if (!rule)
      return 'Choose a comparison and a whole number. Try the slider to test a value on either side.'
    for (const value of levels) {
      const actual = compare(value, rule.op, rule.num)
      if (actual !== compare(value, a.op, a.cutoff)) {
        const edge =
          value === rule.num
            ? ` Your comparison ${rule.op}${actual ? ' includes' : ' excludes'} equality.`
            : ''
        return `At ${value}, your rule says “${actual ? a.yes : a.no}”. It should say “${actual ? a.no : a.yes}”.${edge}`
      }
    }
    return
  }
  if (!/^[01]+$/.test(answer) || answer.length !== a.changes.length)
    return 'Select each round where the rule is true.'
  for (const [i, s] of stepsOf(a).entries()) {
    if ((answer[i] === '1') !== s.active)
      return `Look at round ${i + 1}. The value changes from ${s.before} to ${s.value} before testing ${a.input} ${a.op} ${a.cutoff}.`
  }
}
