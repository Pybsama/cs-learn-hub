import type { Task } from '../../engine/types'
import type { Program } from '../../engine/code/activity'
import type { Inputs } from '../../engine/code/machine'

type Example = [Inputs, string]
export function interval(
  name: string,
  first: number,
  last: number,
  start: number,
  rule: (value: number) => number,
) {
  if (
    ![first, last, start].every(Number.isSafeInteger) ||
    last <= first ||
    last - first >= 64 ||
    start < first ||
    start > last
  )
    throw new Error('Use a short integer interval and choose one of its values to start.')
  const values = Array.from({ length: last - first + 1 }, (_, i) => first + i)
  const cases: Example[] = [start, ...values.filter((v) => v !== start)].map((value) => [
    { [name]: value },
    String(rule(value)),
  ])
  return { cases, interval: { name, first, last } }
}
export interface Snippet {
  id: string
  version?: number
  role?: Task['role']
  title: string
  prompt: string
  source: string
  calls?: Program['calls']
  interval?: Program['interval']
  output?: string
  edit?: [starter: string, expression: string]
  cases?: Example[]
  trap?: [string, string]
  hint: string
  guide: string
  explain: string
  insight?: string
}

export function c(t: Snippet): Task {
  const cases = t.cases?.map(([inputs, expected]) => ({ inputs, expected })) ?? [
    { inputs: {}, expected: t.output ?? '' },
  ]
  const activity: Program = {
    kind: 'c',
    mode: t.edit ? 'edit' : 'predict',
    source: t.source,
    calls: t.calls,
    interval: t.interval,
    starter: t.edit?.[0] ?? '',
    sample: t.edit?.[1] ?? cases[0].expected,
    cases,
    traps: t.trap ? [t.trap] : [],
  }
  return {
    id: t.id,
    version: t.version ?? 1,
    role: t.role ?? 'review',
    title: t.title,
    prompt: t.prompt,
    activity,
    action: t.edit ? 'Run checks' : 'Check output',
    hints: [
      t.hint,
      t.guide,
      (t.edit ? `One expression is ${activity.sample}. ` : `The output is ${activity.sample}. `) +
        t.explain,
    ],
    insight: t.insight ?? (t.edit ? 'All examples work' : 'You traced the output'),
    explanation: t.explain,
  }
}
