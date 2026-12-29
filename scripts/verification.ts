import { statSync } from 'node:fs'
import type { Concept } from '../src/curriculum/catalogue'
import type { Lesson } from '../src/engine/types'
import type { Evidence } from '../src/curriculum/courseTypes'
import { records } from '../src/curriculum/generated/evidence'
import { lessonOwner } from '../src/curriculum/courses'

export const evidence: Record<string, Evidence> = {}
for (const { course, root, entries } of records) {
  for (const [lesson, item] of Object.entries(entries)) {
    if (lessonOwner(lesson) !== course)
      throw new Error(
        `${course}/evidence.ts contains evidence for a lesson not in this course: ${lesson}`,
      )
    if (typeof item.source !== 'string' || !/^[\w-]+(\/[\w-]+)*$/.test(item.source))
      throw new Error(`${course}/evidence.ts needs a source path without a file extension for ${lesson}`)
    evidence[lesson] = { ...item, source: `${root}/${item.source}.ts` }
  }
}

export function recordLinks(item: Evidence) {
  return {
    source: item.source.endsWith('.ts') ? item.source : `src/curriculum/${item.source}.ts`,
    unit: item.unit.map((name) => `tests/${name}.test.ts`),
    browser: item.browser.map((name) => `e2e/${name}.spec.ts`),
    observations: item.observations ? [item.observations] : [],
  }
}

export function registerIssues(
  concepts: Concept[],
  lessons: Lesson[],
  entries: Record<string, Evidence>,
) {
  const errors: string[] = []
  const ids = new Set(concepts.map((c) => c.id))
  const published = new Set(lessons.map((l) => l.id))
  for (const { id } of lessons) {
    if (!entries[id]) errors.push(`${id} needs a coverage record`)
  }
  for (const [id, item] of Object.entries(entries)) {
    if (!published.has(id) || !ids.has(id)) errors.push(`${id} has evidence without a published lesson`)
    if (!['playable', 'verified', 'learner-tested'].includes(item.status))
      errors.push(`${id} has an invalid status`)
    if (!Array.isArray(item.unit) || !Array.isArray(item.browser)) {
      errors.push(`${id} needs lists of unit and browser tests`)
      continue
    }
    if (item.status !== 'playable' && !item.unit.length && !item.browser.length)
      errors.push(`${id} needs a focused test before verification`)
    if (item.status === 'learner-tested' && !item.observations)
      errors.push(`${id} needs a record of learner observations`)
    for (const path of Object.values(recordLinks(item)).flat()) {
      if (!statSync(path, { throwIfNoEntry: false })?.isFile())
        errors.push(`${id} has a missing evidence file ${path}`)
    }
  }
  return errors
}
