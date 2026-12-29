import { courseIds, lessonOwner } from './courses'
import { areas, concepts, units } from './catalogue'
import * as checks from '../engine/check'
import { catalogue, type Catalogue } from './foundations'

export const { lessons, byId, knownConcepts, after, actions } = catalogue(
  checks,
  units.map(({ lesson }) => lesson),
  concepts,
  areas,
)

// Keep all drafts in one backup, with search, review and Next scoped to one course.
export const paths: Record<string, Catalogue> = Object.fromEntries(
  courseIds.map((id) => [
    id,
    catalogue(
      checks,
      lessons.filter((lesson) => lessonOwner(lesson.id) === id),
      concepts,
      areas.filter((area) => area.course === id),
    ),
  ]),
)

export { areas }
