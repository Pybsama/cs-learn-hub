import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { pythonLessons } from '../src/curriculum/cs50p'
import {
  type PyLab,
  type PyLabResult,
  type PyLabResults,
  type PyLabStep,
  pyLabCode,
  pyLabKey,
  pyLabSettings,
  pyLabVariants,
} from '../src/engine/pyLab'

// Inputs come exclusively from the authored course. Use a single reference process,
// with fresh globals and a disposable working directory for each individual case.
const activities = new Map<string, { activity: PyLab; name: string; offset: number }>()
const sources: [string, boolean][] = []
for (const lesson of pythonLessons) {
  for (const task of [...lesson.steps, ...lesson.reviews]) {
    const { activity } = task
    if (activity.kind !== 'pyLab') continue
    const name = `${lesson.id}/${task.id}`
    const problems = pyLabSettings(activity)
    if (problems.length) throw new Error(`${name} ${problems.join(', ')}`)
    const key = pyLabKey(activity)
    if (activities.has(key)) continue
    activities.set(key, { activity, name, offset: sources.length })
    for (const choices of pyLabVariants(activity)) {
      const code = pyLabCode(activity, choices)
      for (const { run } of activity.cases)
        sources.push([`${code}\n${run}`, activity.mode === 'predict'])
    }
  }
}
if (!sources.length) throw new Error('No Python activities found.')
const reference = fileURLToPath(new URL('./pyLab.py', import.meta.url))
const run = spawnSync('python3', ['-I', '-S', '-B', '-X', 'utf8', reference], {
  input: JSON.stringify(sources),
  encoding: 'utf8',
  timeout: 30000,
  env: { PATH: process.env.PATH },
})
if (run.status !== 0) throw new Error(run.error?.message ?? run.stderr)
const observations: { result: PyLabResult; steps?: PyLabStep[] }[] = JSON.parse(run.stdout)
if (observations.length !== sources.length) throw new Error('Incomplete Python comparison.')

const results: PyLabResults = {}
const problems: string[] = []
for (const [key, { activity, name, offset }] of activities) {
  const n = activity.cases.length
  const rows = pyLabVariants(activity).map((_, i) =>
    observations.slice(offset + i * n, offset + (i + 1) * n).map((item) => item.result),
  )
  const solution = rows.findIndex((row) => activity.cases.every((c, i) => c.output === row[i]))
  if (solution === 0 && activity.mode === 'build') problems.push(`${name} starts solved.`)
  if (solution < 0) {
    const expected = activity.cases.map((c) => c.output)
    problems.push(`${name} expected ${JSON.stringify(expected)}, got ${JSON.stringify(rows)}`)
  }
  const steps =
    activity.mode === 'predict'
      ? observations.slice(offset, offset + n).map((item) => item.steps ?? [])
      : undefined
  results[key] = { rows, steps }
}
if (problems.length) throw new Error(problems.join('\n'))

const destination = new URL('../src/curriculum/cs50p/results.json', import.meta.url)
if (process.argv.includes('--check')) {
  const current = JSON.parse(readFileSync(destination, 'utf8')) as PyLabResults
  const stale = [...activities]
    .filter(([key]) => JSON.stringify(current[key]) !== JSON.stringify(results[key]))
    .map(([, { name }]) => name)
  if (stale.length || Object.keys(current).length !== activities.size)
    throw new Error(`Stale Python results (${stale.join(', ')}). Run npm run python:fixtures.`)
} else {
  // One record per program keeps regenerated differences small and reviewable.
  const lines = Object.entries(results).map(
    ([key, rows]) => `  ${JSON.stringify(key)}: ${JSON.stringify(rows)}`,
  )
  writeFileSync(destination, `{\n${lines.join(',\n')}\n}\n`)
}
console.log(`Compared ${sources.length} Python runs across ${activities.size} programs.`)
