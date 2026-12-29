import { hasPython } from '../scripts/runtimes'
import { runPyInput } from '../src/engine/pyInput'
import { runLedger, runList } from '../src/engine/pyData'
import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { lessons } from '../src/curriculum'
import { runPyLoop } from '../src/engine/pyLoop'

// Only the shipped lesson examples enter this independent interpreter check.
const python = hasPython()
test('published Python examples agree with the reference interpreter', {
  skip: !python && 'python3 unavailable',
}, (t) => {
  const sources: string[] = []
  const expected: string[] = []
  const record = (code: string, output: string) => {
    const label = `trial${sources.length}`
    sources.push(`def ${label}():\n    ${code.replaceAll('\n', '\n    ')}\n${label}()\nprint('---')`)
    expected.push(output)
  }
  for (const lesson of lessons)
    for (const task of [...lesson.steps, ...lesson.reviews]) {
      const a = task.activity
      if (a.kind === 'pyInput') {
        for (const [text, goal] of a.cases) {
          const plan = a.mode === 'edit' ? a.sample : a.starter
          for (const choice of new Set([plan, a.starter])) {
            const result = runPyInput(a.action, choice, text)
            const actual = result.fault ?? result.output
            if (choice === plan) assert.equal(actual, goal)
            const code = `def input():\n    return ${JSON.stringify(text)}\ntry:\n    ${result.code.replaceAll('\n', '\n    ')}\nexcept (TypeError, ValueError) as exc:\n    print(type(exc).__name__)`
            record(code, actual)
          }
        }
      }
      if (a.kind === 'pyData') {
        if (a.mode === 'ledger') {
          const result = runLedger(a, a.sample)
          const script = `log = ${JSON.stringify(a.rows)}\n${result.code}\nfor k in sorted(d):\n    print(k, d[k])`
          record(
            script,
            Object.keys(a.goal)
              .sort()
              .map((k) => `${k} ${a.goal[k]}`)
              .join(' '),
          )
        } else {
          const result = runList(a, a.mode === 'slice' ? a.sample : a.starter)
          record(result.code, a.mode === 'slice' ? a.goal : a.sample)
        }
      }
      if (a.kind === 'pyLoop') {
        const result = runPyLoop(a.body, a.mode === 'edit' ? a.sample : a.starter)
        assert.equal(result.output, a.output)
        record(result.code, a.output)
        if (a.mode === 'edit') {
          const starter = runPyLoop(a.body, a.starter)
          record(starter.code, starter.output)
        }
      }
    }
  assert.ok(sources.length)
  const run = spawnSync('python3', ['-I', '-S', '-'], {
    input: sources.join('\n'),
    encoding: 'utf8',
    timeout: 5000,
    env: {},
  })
  assert.equal(run.status, 0, run.error?.message ?? run.stderr)
  const actual = run.stdout
    .replaceAll('\r\n', '\n')
    .split('---\n')
    .slice(0, -1)
    .map((result) => result.trim().replaceAll('\n', ' '))
  assert.deepEqual(actual, expected)
  t.diagnostic(`${expected.length} Python runs checked`)
})

test('Python agrees about clipping, default bounds and negative steps', {
  skip: !python && 'python3 unavailable',
}, async (t) => {
  const { slicePositions } = await import('../src/engine/pyData')
  const bounds = ['', '-8', '-3', '-1', '0', '1', '3', '8']
  const samples: string[] = []
  const expected: number[][] = []
  for (const left of bounds)
    for (const right of bounds)
      for (const step of ['', '-3', '-1', '1', '2']) {
        const text = `${left}:${right}:${step}`
        samples.push(`items[${text}]`)
        expected.push(slicePositions(5, text).indices)
      }
  const code = `items=list(range(5))\nprint([${samples.join(',')}])`
  const run = spawnSync('python3', ['-I', '-S', '-'], {
    input: code,
    encoding: 'utf8',
    env: {},
    timeout: 5000,
  })
  assert.equal(run.status, 0, run.error?.message ?? run.stderr)
  assert.deepEqual(JSON.parse(run.stdout), expected)
  t.diagnostic(`${expected.length} list slices checked`)
})

test('studio Python matches every operation, edge and gate for all ten values and settings', {
  skip: !python && 'python3 unavailable',
}, async (t) => {
  const { actions, gates, codeForMachine, deck, showState, step } = await import(
    '../src/engine/studio/device'
  )
  const scripts: string[] = []
  const expected: string[] = []
  for (const edge of ['wrap', 'stop'] as const)
    for (const [i, op] of actions.entries())
      for (let start = 0; start < 10; start++) {
        const m = {
          ...deck[0],
          start,
          target: start,
          edge,
          gate: gates[i % gates.length],
          ops: [op, actions[(i + 1) % actions.length]] as [typeof op, typeof op],
        }
        scripts.push(
          `${codeForMachine(m)}\nprint(n)\nfor k in range(10):\n    print(press(k,"A"),press(k,"B"),screen(k))`,
        )
        expected.push(String(start))
        for (let n = 0; n < 10; n++)
          expected.push([step(m, n, 'A'), step(m, n, 'B'), showState(m, n).active ? 2 : 1].join(' '))
      }
  const output = spawnSync('python3', ['-I', '-S', '-'], {
    input: scripts.join('\n'),
    encoding: 'utf8',
    timeout: 5000,
  })
  assert.equal(output.status, 0, output.stderr)
  assert.deepEqual(output.stdout.trim().split(/\r?\n/), expected)
  t.diagnostic(
    `${scripts.length} machines, ${scripts.length * 20} transitions, ${scripts.length * 10} screens`,
  )
})
