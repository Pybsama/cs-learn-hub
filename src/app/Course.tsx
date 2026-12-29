import { createContext, useContext } from 'react'
import { foundations } from '../curriculum/foundations'
import type { CourseId } from '../curriculum/courses'
import type { Book } from '../progress/book'
import { latestRun } from '../progress/navigation'

export type LoadedCourse = typeof foundations & {
  panels?: typeof import('../ui/Advanced')
  paths?: Record<CourseId, typeof foundations>
}
export const Course = createContext<LoadedCourse & { course: CourseId; resume: string }>({
  ...foundations,
  course: 'cs50x',
  resume: '#/learn/bits',
})
export function useCourse() {
  return useContext(Course)
}

// The full path can offer an updated exercise. Only offer a direct resume
// link to work that can already be reopened with the current download.
export function latestDraft(book: Book, byId: LoadedCourse['byId'], which: 'all' | 'started' = 'all') {
  return latestRun(
    book,
    (r) => !r.complete && byId.has(r.conceptId) && (which === 'all' || r.started !== 0),
  )
}

export function MoreLessons({ book, failed, saved }: { book: Book; failed: boolean; saved: boolean }) {
  const { byId, knownConcepts } = useCourse()
  const partial = latestDraft(book, byId, 'started')
  const lesson = partial && byId.get(partial.conceptId)
  const review = partial && book.reviews?.[partial.conceptId] === partial
  const task = lesson && (review ? lesson.reviews : lesson.steps).find((t) => t.id === partial?.taskId)
  return (
    <section className="summary available-lessons">
      <div role="status">
        <h1>{failed ? 'We couldn’t load the full path' : 'Opening the full path…'}</h1>
        <p className="lead">
          The six foundation lessons are available now.{' '}
          {failed &&
            (saved
              ? 'Your saved work is still on this device. Retry when you have a connection.'
              : 'Keep this tab open to preserve unsaved work.')}
        </p>
      </div>
      <div className="actions">
        {lesson && task ? (
          <a href={`#/${review ? 'practice' : 'learn'}/${lesson.id}`} className="primary">
            Resume {review ? 'review' : 'lesson'} · {task.title}
          </a>
        ) : (
          <a href="#/learn/bits" className="primary">
            Back to foundations
          </a>
        )}
        {failed && saved && (
          <button type="button" className="secondary" onClick={() => location.reload()}>
            Reload and retry
          </button>
        )}
      </div>
      <details>
        <summary>Browse foundation lessons</summary>
        <nav aria-label="Foundation lessons">
          {knownConcepts.map((c) => (
            <a key={c.id} href={`#/learn/${c.id}`}>
              {c.title}
            </a>
          ))}
        </nav>
      </details>
    </section>
  )
}
