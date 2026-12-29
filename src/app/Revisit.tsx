import { ChevronLeft, RotateCcw } from 'lucide-react'
import { useLayoutEffect, useState } from 'react'
import { describeAnswer } from '../engine/describe'
import type { Lesson } from '../engine/types'
import { emptyBook, type Book } from '../progress/book'
import { savedTries, copyTry, type SavedTry } from '../progress/revisit'
import { useCourse } from './Course'
import { courses } from '../curriculum/courses'
import { LessonPage } from './LessonPage'

function label({ task, attempt, number }: SavedTry) {
  const result = attempt.ok ? (attempt.help ? 'Solved with help' : 'Solved') : 'Needs a change'
  return `${task.title} · Try ${number} · ${result}`
}

function PracticeCopy({
  lesson,
  selected,
  choices,
}: {
  lesson: Lesson
  selected: SavedTry
  choices: SavedTry[]
}) {
  const { actions, course } = useCourse()
  const [opening] = useState(() => copyTry(lesson, selected, actions))
  const [trial, edit] = useState(opening.book)
  const [reset, remount] = useState(0)
  useLayoutEffect(() => {
    if (reset) document.getElementById('task')?.focus()
  }, [reset])
  const { attempt, task } = selected
  const restore = (b: Book) => {
    edit(b)
    remount((k) => k + 1)
  }
  return (
    <>
      <aside className="copy-tools" aria-label="Practice with saved work">
        <div className="copy-bar">
          <a className="copy-back" href={`${courses[course].prefix}/review`}>
            <ChevronLeft size={18} aria-hidden />
            Back to Review
          </a>
          <button className="bare" type="button" onClick={() => restore(opening.book)}>
            <RotateCcw size={16} aria-hidden />
            Reset copy
          </button>
        </div>
        <p>
          <strong>{label(selected)}</strong>. Changes stay here until you leave or reload.
        </p>
        {choices.length > 1 && (
          <details className="copy-choice">
            <summary>Open another attempt</summary>
            <nav aria-label="Saved attempts">
              {choices
                .filter((c) => c !== selected)
                .map((c) => (
                  <a href={c.href} key={c.href}>
                    {label(c)}
                  </a>
                ))}
            </nav>
          </details>
        )}
        <details className="copy-original">
          <summary>Compare with the saved attempt</summary>
          <code>{describeAnswer(task, attempt.answer)}</code>
          <p>{attempt.message}</p>
        </details>
      </aside>
      <LessonPage
        key={reset}
        mode="copy"
        lesson={opening.topic}
        book={trial}
        dispatch={(action) => {
          if (action.type === 'next') restore(emptyBook())
          else edit((current) => actions.apply(current, opening.topic, action, 0))
        }}
      />
    </>
  )
}

export function Revisit({ hash, book }: { hash: string; book: Book }) {
  const { byId, course } = useCourse()
  const clean = hash.replace(/\/+$/, '')
  const [, prefix, ...parts] = clean.split('/')
  const canonical = Object.hasOwn(courses, prefix) ? `#/${parts.join('/')}` : clean
  const lesson = byId.get(canonical.split('/')[2])
  const choices = lesson ? savedTries(lesson, book.attempts) : []
  const selected = choices.find((item) => item.href === canonical)
  if (!lesson || !selected)
    return (
      <section className="summary">
        <h1>This attempt is unavailable</h1>
        <p>The saved work or the activity may have changed. Open Review to find an available copy.</p>
        <a className="primary" href={`${courses[course].prefix}/review`}>
          Back to Review
        </a>
      </section>
    )
  return (
    <PracticeCopy
      key={JSON.stringify(selected.attempt)}
      lesson={lesson}
      selected={selected}
      choices={choices}
    />
  )
}
