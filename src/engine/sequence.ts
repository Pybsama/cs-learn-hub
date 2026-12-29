export interface Deck {
  commands: string[]
  sample: string[]
  limit: number
  starter?: string[]
}
export function steps(answer: string) {
  return answer ? answer.split(' | ') : []
}
export function program(list: string[]) {
  return list.join(' | ')
}
export function validProgram(a: Deck, value: string) {
  const list = steps(value)
  return list.length <= a.limit && list.every((s) => a.commands.includes(s))
}
export function deckIssues(a: Deck) {
  const errors: string[] = []
  if (!Number.isInteger(a.limit) || a.limit < 1 || a.limit > 12)
    errors.push('choose a short program limit')
  if (
    a.commands.length < 2 ||
    a.commands.length > 12 ||
    new Set(a.commands).size !== a.commands.length ||
    a.commands.some((s) => !s.trim() || s.includes('|') || s.length > 45)
  )
    errors.push('use a small palette of distinct commands')
  if (!validProgram(a, program(a.sample)) || !validProgram(a, program(a.starter ?? [])))
    errors.push('sample or starter contains an unavailable command')
  return errors
}
