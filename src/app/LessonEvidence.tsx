import { Glyph } from '../art/Glyph'
import type { MouseEvent } from 'react'
import type { Lesson, Task } from '../engine/types'
import { recommendation, type Book, type Mode } from '../progress/book'
import { reviewState } from '../progress/navigation'
import type { Session } from './useBook'

export function followsHere(event: MouseEvent<HTMLAnchorElement>) {
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.altKey &&
    !event.shiftKey
  )
}

export function ReviewLink({
  lesson,
  session,
  origin,
  requested,
  style = 'secondary',
}: {
  lesson: Lesson
  session: Session
  origin?: Mode
  requested?: Task
  style?: string
}) {
  const status = reviewState(session.book, lesson)
  const next = requested ?? recommendation(session.book, lesson).task
  const repeat = status.firstStarts.has(`${next.id}/${next.version}`)
  const text = status.reviewInProgress
    ? 'Resume review'
    : repeat
      ? 'Replay a challenge'
      : origin
        ? 'Try a fresh challenge'
        : 'Start review'
  return (
    <a
      className={style}
      href={`#/practice/${lesson.id}`}
      onClick={(event) => {
        if (!followsHere(event)) return
        if (origin) session.select(lesson, origin, 'review')
        session.openReview(lesson, requested?.id)
      }}
    >
      <Glyph name="RotateCcw" size={18} />
      {text}
    </a>
  )
}

export function Achievement({ lesson, book, mode }: { lesson: Lesson; book: Book; mode: Mode }) {
  const data = reviewState(book, lesson)
  const run = mode === 'review' ? data.activeReview : book.runs[lesson.id]
  const latest = data.attempts.findLast(
    (a) =>
      a.role === (mode === 'review' ? 'review' : 'challenge') &&
      a.taskId === run?.taskId &&
      a.version === run.version &&
      a.at >= (run.started ?? 0),
  )
  if (!latest) return null
  const reason = recommendation(book, lesson).reason
  const followUp = data.reviewInProgress
    ? 'Your unfinished review is waiting.'
    : data.freshAvailable
      ? (reason ?? 'Try the idea again in a different setting.')
      : 'You can revisit your work at any time.'
  const text = latest.independent
    ? 'You solved the new problem on your first try without help.'
    : latest.help
      ? `You used help to finish. ${followUp}`
      : latest.first === false
        ? `You corrected your answer. ${followUp}`
        : latest.fresh === false
          ? 'You revisited a familiar task. Earlier results stay in your history.'
          : 'You finished this activity.'
  return (
    <p className="evidence">
      <Glyph name="Check" size={20} />
      {text}
    </p>
  )
}
