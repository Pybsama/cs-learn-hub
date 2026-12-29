import { lessonCourse } from './courses'
import { foundationSource } from './generated/registry'
import * as base from '../engine/base'
import { actionsFor } from '../progress/book'
import { storageFor } from '../progress/storage'
import { conditions } from './conditions'
import { events, loops } from './blocks'
import type { Area } from './courseTypes'
import { foundationArea, opening, type Concept } from './opening'
import { binary } from './signals'
import { codes } from './codes'
import { pixels } from './pixels'
import type { Checks, Lesson } from '../engine/types'
export function catalogue(
  checks: Checks,
  lessons: Lesson[],
  concepts: Concept[],
  areas: Area[],
  continuesAt?: string,
) {
  const byId = new Map(lessons.map((lesson) => [lesson.id, lesson]))
  const knownConcepts = concepts.filter((c) => byId.has(c.id))
  // The last foundation summary and its onward link also work before a second download.
  function after(id: string) {
    const index = knownConcepts.findIndex((c) => c.id === id)
    if (index < 0) return
    const next = knownConcepts[index + 1] ?? concepts.find((c) => c.id === continuesAt)
    if (next && lessonCourse(next.id) === lessonCourse(id)) return next
  }
  const state = actionsFor(checks)
  const actions = { ...state, ...storageFor(checks, state) }
  return { lessons, byId, knownConcepts, after, actions, areas }
}
export const foundations = catalogue(
  base,
  [binary, codes, pixels, events, loops, conditions],
  opening,
  [foundationArea(foundationSource)],
  'c-values',
)
export type Catalogue = typeof foundations
