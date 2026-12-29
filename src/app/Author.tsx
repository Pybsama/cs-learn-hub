import { useState } from 'react'
import { knownConcepts, lessons, actions } from '../curriculum'
import { areas, concepts } from '../curriculum/catalogue'
import { courses, lessonCourse, listedCourses } from '../curriculum/courses'
import { auditCourse, example } from '../engine/author'
import type { Lesson } from '../engine/types'
import { emptyBook } from '../progress/book'
import { LessonPage } from './LessonPage'

const diagnostics = auditCourse(concepts, lessons)

/** A disposable in-memory run deliberately disconnected from the learner's storage. */
export default function Author({ lesson, taskId }: { lesson: Lesson; taskId?: string }) {
  const concept = concepts.find((c) => c.id === lesson.id)
  const course = lessonCourse(lesson.id)
  const area = areas.find((a) => a.course === course && a.id === concept?.area)
  const [book, setBook] = useState(emptyBook)
  const all = [...lesson.steps, ...lesson.reviews]
  const task = all.find((t) => t.id === taskId) ?? all[0]
  const related =
    task.role === 'challenge' ? lesson.reviews.find((t) => t.id === lesson.afterFeedback?.id) : undefined
  const selected = { ...lesson, steps: [task] }
  return (
    <>
      <aside className="author" aria-label="Author preview">
        <div className="author-title">
          <strong>Author preview</strong>
          <span>Try this activity without saving any progress.</span>
        </div>
        <div className="preview-tools">
          <label>
            Preview lesson
            <select
              value={lesson.id}
              onChange={(e) => {
                location.hash = `#/author/${e.target.value}`
              }}
            >
              {knownConcepts
                .filter((c) => {
                  const owner = lessonCourse(c.id)
                  return owner === course || listedCourses.includes(owner)
                })
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {courses[lessonCourse(c.id)].name} · {c.title}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Activity
            <select
              value={task.id}
              onChange={(e) => {
                location.hash = `#/author/${lesson.id}/${e.target.value}`
              }}
            >
              {all.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.role} · {t.title}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="secondary" onClick={() => setBook(emptyBook())}>
            Reset preview
          </button>
          <button
            type="button"
            className="secondary"
            onClick={() =>
              setBook(actions.apply(emptyBook(), selected, { type: 'edit', answer: example(task) }, 0))
            }
          >
            Load example
          </button>
        </div>
        {diagnostics.length > 0 && (
          <div className="note notice" role="alert">
            {diagnostics.map((message) => (
              <p key={message}>{message}</p>
            ))}
          </div>
        )}
        <details>
          <summary>
            {lesson.id} v{lesson.version} / {task.id} v{task.version} · {task.activity.kind}
          </summary>
          <p>
            <strong>Goal</strong> — {concept?.outcome}
          </p>
          <p>
            <strong>Watch for</strong> — {concept?.misconception}
          </p>
          <p>
            <strong>Builds on</strong> — {concept?.requires.join(', ') || 'No prerequisites'}
          </p>
          <p>
            <strong>Hints</strong>
          </p>
          <ol>
            {task.hints.map((hint) => (
              <li key={hint}>{hint}</li>
            ))}
          </ol>
          <p>{task.explanation}</p>
          {related && (
            <p>
              <strong>After feedback</strong> — {lesson.afterFeedback?.reason}{' '}
              <a href={`#/author/${lesson.id}/${related.id}`}>{related.title}</a>
            </p>
          )}
          {area?.url && <a href={area.url}>Official reference</a>}
        </details>
      </aside>
      <LessonPage
        mode="preview"
        lesson={selected}
        book={book}
        dispatch={(action) =>
          setBook((b) => (action.type === 'next' ? emptyBook() : actions.apply(b, selected, action, 0)))
        }
      />
    </>
  )
}
