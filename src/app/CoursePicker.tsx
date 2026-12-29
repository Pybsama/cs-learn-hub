import { courses, listedCourses, type CourseId } from '../curriculum/courses'

export function CoursePicker({ course, page, id }: { course: CourseId; page: string; id?: string }) {
  function destination(key: CourseId) {
    const { prefix, home } = courses[key]
    return page === 'explore' || (page === 'review' && !id) ? `${prefix}/${page}` : home
  }

  return (
    <nav className="course-switch" aria-label="Choose a course">
      {listedCourses.length > 2 ? (
        <select
          aria-label="Course"
          value={course}
          onChange={(event) => {
            location.hash = destination(event.currentTarget.value)
          }}
        >
          {!listedCourses.includes(course) && (
            <option value={course} hidden disabled>
              {courses[course].name}
            </option>
          )}
          {listedCourses.map((key) => (
            <option key={key} value={key}>
              {courses[key].name}
            </option>
          ))}
        </select>
      ) : (
        listedCourses.map((key) => (
          <a key={key} href={destination(key)} aria-current={course === key ? 'true' : undefined}>
            {courses[key].name}
          </a>
        ))
      )}
    </nav>
  )
}
