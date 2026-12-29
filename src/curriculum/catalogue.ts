import { contents } from './generated/content'
import { courses, courseIds } from './fullCourses'
import type { Area } from './courseTypes'
export type { Concept, Status } from './opening'
export const { edition, source } = courses.cs50x

export const areas: Area[] = courseIds.flatMap((course) =>
  contents[course].areas.map(({ id, title, label, official, url }) => ({
    course,
    id,
    title,
    label: label ?? title,
    official: official ?? title,
    url: url ?? courses[course].source,
  })),
)
export const units = courseIds.flatMap((course) => contents[course].units)
export const concepts = units.map(({ concept }) => concept)
