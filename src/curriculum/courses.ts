import { links, lessonGroups, preview } from './generated/registry.ts'
import type { CourseDirectory, CourseId } from './courseTypes'
export type { Course, CourseId, CourseLink } from './courseTypes'
export { hasUnlisted } from './generated/registry.ts'

export const courses = links
export const courseIds = Object.keys(links)
export const listedCourses = courseIds.filter(
  (id) => courses[id].status === 'published' || (preview && courses[id].status === 'draft'),
)
const owners = new Map<string, CourseId>()
function indexLessons(course: CourseId, group: string) {
  for (const lesson of group.split(' ')) owners.set(lesson, course)
}
for (const course of courseIds) indexLessons(course, lessonGroups[course])

// An unlisted link can open the same catalogue as Explore. Keep these courses
// out of the public picker even after a guest has visited one directly.
export function registerUnlisted(directory: CourseDirectory) {
  for (const [id, link] of Object.entries(directory.links)) {
    if (Object.hasOwn(courses, id)) continue
    courses[id] = link
    courseIds.push(id)
    indexLessons(id, directory.lessonGroups[id])
  }
}

export function lessonOwner(id?: string): CourseId | undefined {
  return id ? owners.get(id) : undefined
}

// Historical bookmarks can contain removed lesson IDs. Only use this fallback to
// pick the surrounding page. Resume and recovery require a real owner.
export function lessonCourse(id?: string): CourseId {
  return lessonOwner(id) ?? (id?.startsWith('p-') ? 'cs50p' : 'cs50x')
}
