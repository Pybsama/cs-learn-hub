/** The project language has ten possible states and no loops or external effects.
 * All artwork and text are data. User input never becomes executable source. */
export const actions = ['plus', 'minus', 'plus2', 'minus2', 'reset', 'zero', 'twice', 'flip'] as const
type Action = (typeof actions)[number]
export const actionText: Record<Action, string> = {
  plus: 'Add 1',
  minus: 'Subtract 1',
  plus2: 'Add 2',
  minus2: 'Subtract 2',
  reset: 'Return to start',
  zero: 'Set to 0',
  twice: 'Double',
  flip: 'Swap n for 9 − n',
}
const operation: Record<Action, (n: number, start: number) => number> = {
  plus: (n) => n + 1,
  minus: (n) => n - 1,
  plus2: (n) => n + 2,
  minus2: (n) => n - 2,
  reset: (_, start) => start,
  zero: () => 0,
  twice: (n) => n * 2,
  flip: (n) => 9 - n,
}
export const gates = ['atLeast', 'below', 'equal', 'odd'] as const
export const themes = ['lagoon', 'peach', 'plum', 'meadow'] as const
export type Theme = (typeof themes)[number]
export const skins: Record<Theme, { cover: string; shadow: string; paper: string; ink: string[] }> = {
  lagoon: {
    cover: '#a1eddc',
    shadow: '#55afa6',
    paper: '#152c48',
    ink: ['#1d3c5a', '#73f5cc', '#ffdc77', '#ff9486'],
  },
  peach: {
    cover: '#ffbea7',
    shadow: '#da796e',
    paper: '#38253f',
    ink: ['#45314f', '#ff937d', '#ffde8e', '#b6f4ea'],
  },
  plum: {
    cover: '#c2b3ff',
    shadow: '#8b79db',
    paper: '#252451',
    ink: ['#323264', '#cfbaff', '#ffcc74', '#74eac3'],
  },
  meadow: {
    cover: '#e7ec93',
    shadow: '#adbb63',
    paper: '#1c3739',
    ink: ['#274445', '#bfee87', '#ffdc79', '#ffa487'],
  },
}
export type Side = 0 | 1
export type Key = 'A' | 'B'
export type Machine = {
  title: string
  buttons: [string, string]
  messages: [string, string]
  pictures: [string, string]
  theme: Theme
  start: number
  ops: [Action, Action]
  edge: 'stop' | 'wrap'
  gate: (typeof gates)[number]
  target: number
}
function pixels(...lines: string[]) {
  return lines.join('').replaceAll('.', '0')
}
const seed = pixels(
  '........',
  '........',
  '........',
  '...11...',
  '....1...',
  '..2222..',
  '.222222.',
  '........',
)
const flower = pixels(
  '..333...',
  '.33233..',
  '.32223..',
  '..333...',
  '.1.1.11.',
  '..1111..',
  '...1....',
  '..222...',
)
const moon = pixels(
  '..222...',
  '.222....',
  '222...1.',
  '222.....',
  '2222....',
  '.222221.',
  '..2222..',
  '........',
)
const sun = pixels(
  '...2....',
  '.2....2.',
  '..2332..',
  '2.3333.2',
  '..3333..',
  '..2332..',
  '.2....2.',
  '....2...',
)
const hull = pixels(
  '...1....',
  '..111...',
  '...1....',
  '..111...',
  '..212...',
  '.22222..',
  '..222...',
  '11111111',
)
const flag = pixels(
  '...1333.',
  '...1333.',
  '...1....',
  '..111...',
  '..212...',
  '.22222..',
  '..222...',
  '11111111',
)
export const deck: Machine[] = [
  {
    title: 'Pocket garden',
    buttons: ['Water', 'Rest'],
    messages: ['A tiny seed', 'In bloom'],
    pictures: [seed, flower],
    theme: 'meadow',
    start: 0,
    ops: ['plus', 'minus'],
    gate: 'atLeast',
    target: 3,
    edge: 'stop',
  },
  {
    title: 'Day and night',
    buttons: ['Advance', 'Dawn'],
    messages: ['Moonlight', 'Daylight'],
    pictures: [moon, sun],
    theme: 'plum',
    start: 1,
    ops: ['plus2', 'zero'],
    gate: 'below',
    target: 5,
    edge: 'wrap',
  },
  {
    title: 'Harbour call',
    buttons: ['Signal', 'Return'],
    messages: ['Waiting', 'Come ashore'],
    pictures: [hull, flag],
    theme: 'lagoon',
    start: 0,
    ops: ['plus', 'reset'],
    gate: 'equal',
    target: 2,
    edge: 'stop',
  },
]
export const limits = { title: 32, buttons: 16, messages: 42 }
export const digit = (n: unknown): n is number =>
  typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= 9
export function plain(value: unknown, limit: number): value is string {
  return typeof value === 'string' && value.length <= limit && !/[\n\r]/.test(value)
}
export function hasKeys(value: unknown, keys: string[]) {
  return (
    !!value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.keys(value).length === keys.length &&
    keys.every((k) => Object.hasOwn(value, k))
  )
}
function pair(value: unknown, predicate: (s: unknown) => boolean) {
  return Array.isArray(value) && value.length === 2 && value.every(predicate)
}
export function validMachine(value: unknown): value is Machine {
  const m = value as Machine
  return (
    hasKeys(m, Object.keys(deck[0])) &&
    plain(m.title, limits.title) &&
    pair(m.buttons, (s) => plain(s, limits.buttons)) &&
    pair(m.messages, (s) => plain(s, limits.messages)) &&
    pair(m.pictures, (s) => typeof s === 'string' && /^[0-3]{64}$/.test(s)) &&
    themes.includes(m.theme) &&
    digit(m.start) &&
    digit(m.target) &&
    pair(m.ops, (k) => actions.some((op) => op === k)) &&
    gates.includes(m.gate) &&
    (m.edge === 'stop' || m.edge === 'wrap')
  )
}
export function explainPress(m: Machine, n: number, key: Key) {
  const op = m.ops[key === 'A' ? 0 : 1]
  const raw = operation[op](n, m.start)
  const value = m.edge === 'wrap' ? (raw + 10) % 10 : Math.min(9, Math.max(0, raw))
  return { action: actionText[op], raw, value }
}
export function step(m: Machine, n: number, key: Key) {
  return explainPress(m, n, key).value
}
export function showState(m: Machine, value: number) {
  const active =
    m.gate === 'odd'
      ? value % 2 === 1
      : m.gate === 'atLeast'
        ? value >= m.target
        : m.gate === 'equal'
          ? value === m.target
          : value < m.target
  const side = active ? 1 : 0
  return { value, active, message: m.messages[side], picture: m.pictures[side] }
}
export function runMachine(m: Machine, keys: string) {
  let n = m.start
  return [
    showState(m, n),
    ...[...keys].map((k) => {
      n = step(m, n, k as Key)
      return showState(m, n)
    }),
  ]
}
export function changePixel(m: Machine, side: Side, index: number, value: string): Machine {
  if (!Number.isInteger(index) || index < 0 || index >= 64 || !/^[0-3]$/.test(value)) return m
  const image = m.pictures[side]
  const pictures: [string, string] = [...m.pictures]
  pictures[side] = image.slice(0, index) + value + image.slice(index + 1)
  return { ...m, pictures }
}
export function swapBoard(m: Machine): Machine {
  return { ...m, pictures: [m.pictures[1], m.pictures[0]], messages: [m.messages[1], m.messages[0]] }
}
export function gateText(m: Machine) {
  if (m.gate === 'odd') return 'n % 2 == 1'
  return `n ${m.gate === 'atLeast' ? '>=' : m.gate === 'equal' ? '==' : '<'} ${m.target}`
}
export function codeForMachine(m: Machine) {
  const update: Record<Action, string> = {
    plus: 'n + 1',
    minus: 'n - 1',
    plus2: 'n + 2',
    minus2: 'n - 2',
    twice: '2 * n',
    reset: String(m.start),
    zero: '0',
    flip: '9 - n',
  }
  return `n = ${m.start}\n\ndef press(n, key):\n    if key == "A":\n        n = ${update[m.ops[0]]}\n    else:\n        n = ${update[m.ops[1]]}\n    return ${m.edge === 'wrap' ? 'n % 10' : 'min(9, max(0, n))'}\n\ndef screen(n):\n    return 2 if ${gateText(m)} else 1`
}
