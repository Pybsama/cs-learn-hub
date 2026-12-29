import { calculate, scalar } from './expression'

export const starters = [
  { title: 'Diagonal', rule: 'x == y' },
  { title: 'Steps', rule: 'x < y' },
  { title: 'Stripes', rule: 'x % 2 == 0' },
]

export const targets = [
  {
    id: 'cross',
    title: 'An X',
    bits: ['10001', '01010', '00100', '01010', '10001'].join(''),
    hint: 'One diagonal has equal coordinates. Look at the sums along the other, from (4, 0) to (0, 4).',
    guide:
      'The second diagonal has x + y equal to 4. Join both tests with || so either line can light a square.',
    solution: 'x == y || x + y == 4',
  },
  {
    id: 'frame',
    title: 'A frame',
    bits: ['11111', '10001', '10001', '10001', '11111'].join(''),
    hint: 'A square on the edge has a coordinate at one of the two limits.',
    guide:
      'x == 0 lights the left edge. Add a test for the right edge, then for the top and bottom. Join them with ||.',
    solution: 'x == 0 || x == 4 || y == 0 || y == 4',
  },
  {
    id: 'checks',
    title: 'A chequerboard',
    bits: ['10101', '01010', '10101', '01010', '10101'].join(''),
    hint: 'Moving one step right or down changes a lit square to a dark one. What happens to the sum of the coordinates?',
    guide:
      'The lit squares have even sums. Use % 2 to get the remainder after dividing the sum by 2, then test for zero.',
    solution: '(x + y) % 2 == 0',
  },
] as const
export type Goal = (typeof targets)[number]['id'] | 'free' | 'postcard'
export type Pattern = { rule: string; kept?: string; goal?: Goal }

interface Cell {
  x: number
  y: number
  steps: string[]
  value?: number
  error?: string
}

/** Twenty-five isolated evaluations of a small expression. Never evaluate text as JS. */
export function drawRule(rule: string) {
  const cells = Array.from({ length: 25 }, (_, i): Cell => {
    const x = i % 5,
      y = Math.floor(i / 5)
    const steps: string[] = []
    try {
      if (!rule.trim()) throw new Error('Write a rule using x or y, or try one of the examples.')
      if (rule.length > 100) throw new Error('Use at most 100 characters in the rule.')
      const { value } = calculate(
        rule,
        new Map([
          ['x', scalar(x)],
          ['y', scalar(y)],
        ]),
        undefined,
        (line) => steps.push(line),
      )
      return { x, y, value, steps }
    } catch (e) {
      return { x, y, error: e instanceof Error ? e.message : 'Check this expression.', steps }
    }
  })
  const bits = cells.some((c) => c.error) ? undefined : cells.map((c) => (c.value ? '1' : '0')).join('')
  return { cells, bits }
}
export function compareRule(result: ReturnType<typeof drawRule>, bits: string) {
  return result.cells.flatMap(({ value, error }, i) =>
    error || Boolean(value) !== (bits[i] === '1') ? [i] : [],
  )
}
