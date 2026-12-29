import { definitions } from './generated/details'
import { unlisted } from './generated/unlisted'
import { courses as links, registerUnlisted } from './courses'
import type { Course, CourseId } from './courseTypes'

export {
  listedCourses,
  courseIds,
  lessonOwner,
  lessonCourse,
  type Course,
  type CourseId,
} from './courses'
registerUnlisted(unlisted)
export const courses: Record<CourseId, Course> = Object.fromEntries(
  definitions.map((course) => [course.id, { ...course, ...links[course.id] }]),
)
