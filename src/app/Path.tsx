import { Glyph } from '../art/Glyph'
import { Icon } from '../art/Icon'
import { useCourse } from './Course'
import { courses } from '../curriculum/courses'
import type { Concept } from '../curriculum/catalogue'
import type { Book } from '../progress/book'
import { lessonState } from '../progress/navigation'

export function LessonLink({
  topic,
  book,
  current,
  question,
}: {
  topic: Concept
  book: Book
  current?: string
  question?: string
}) {
  const { byId } = useCourse()
  const { run, complete, restartLesson } = lessonState(book, topic.id)
  const lesson = byId.get(topic.id)
  const here = current === topic.id
  return (
    <a
      className={`path-part${here ? ' current' : ''}`}
      aria-current={here ? 'step' : undefined}
      href={`#/learn/${topic.id}`}
    >
      <Icon id={topic.id} />
      <div>
        <h3>{topic.title}</h3>
        {question && <p>{question}</p>}
        <small>
          {complete && run && !run.complete ? (
            'Resume replay'
          ) : complete ? (
            <>
              <Glyph name="CheckCircle2" size={15} />
              Complete
            </>
          ) : restartLesson ? (
            'Restart'
          ) : run?.started === 0 ? (
            'Updated'
          ) : here ? (
            run ? (
              'In progress'
            ) : (
              'Up next'
            )
          ) : run ? (
            'Resume'
          ) : (
            <>
              <Glyph name="Clock3" size={14} />
              {lesson?.minutes} min
            </>
          )}
        </small>
      </div>
      <Glyph name="ChevronRight" className="link-arrow" size={18} />
    </a>
  )
}

export function Path({ current, book }: { current: string; book: Book }) {
  const { knownConcepts, course } = useCourse()
  const topic = knownConcepts.find((c) => c.id === current)
  const nearby = knownConcepts.filter((c) => c.area === topic?.area)
  return (
    <section
      className={courses[course].layout === 'compact' ? 'related' : 'related grouped-path'}
      aria-label="Learning path"
    >
      <div className="path-head">
        <h2>Your learning path</h2>
        <a href={`${courses[course].prefix}/explore`}>
          Explore all <Glyph name="ArrowRight" size={17} />
        </a>
      </div>
      <div className="path">
        {nearby.map((c) => (
          <LessonLink book={book} topic={c} current={current} key={c.id} />
        ))}
      </div>
    </section>
  )
}
