import type { Lesson } from '../engine/types'
import type { Book, Mode, Run } from './book'
import { lessonOwner, type CourseId } from '../curriculum/courses'

/** Only direct choices from a recent summary count. Returning after a break is a new visit. */
export function choose(
  book: Book,
  conceptId: string,
  mode: Mode,
  choice: string,
  now: number,
  lesson = true,
): Book {
  const point = book.stops?.at(-1)
  if (
    !point ||
    point.choice ||
    (lesson && book.runs[choice]?.complete) ||
    point.conceptId !== conceptId ||
    point.mode !== mode ||
    now < point.at ||
    now - point.at > 30 * 60 * 1000
  )
    return book
  return { ...book, stops: [...(book.stops ?? []).slice(0, -1), { ...point, choice }] }
}

/** A completion outlives its draft. During a replay both states can apply. */
export function lessonState(book: Book, id: string) {
  const run = book.runs[id]
  const complete = !!run?.complete || !!book.stops?.some((s) => s.conceptId === id && s.mode === 'learn')
  const restartLesson =
    !run && (complete || book.attempts.some((a) => a.conceptId === id && a.role !== 'review'))
  const inProgress = run ? !run.complete : restartLesson && !complete
  return { run, complete, restartLesson, inProgress }
}

export function reviewState(book: Book, lesson: Lesson) {
  const activeReview = book.reviews?.[lesson.id]
  const attempts = book.attempts.filter((a) => a.conceptId === lesson.id)
  const priorUse = (book.priorUse ?? []).filter((a) => a.conceptId === lesson.id)
  // A replay cannot measure fresh recall. Distinguish an exhausted set of
  // problems from an opportunity the learner actually had in a given window.
  const firstStarts = new Map<string, number>()
  for (const use of priorUse) firstStarts.set(`${use.taskId}/${use.version}`, use.started)
  for (const a of attempts) {
    if (a.role !== 'review') continue
    const id = `${a.taskId}/${a.version}`
    if (!firstStarts.has(id)) firstStarts.set(id, a.started ?? a.at)
  }
  const versions = lesson.reviews.map((t) => `${t.id}/${t.version}`)
  const freshAvailable = versions.some((key) => !firstStarts.has(key))
  // A replacement starts at zero until the new question actually opens.
  const reviewInProgress = !!activeReview && !activeReview.complete && activeReview.started !== 0
  if (reviewInProgress) {
    const id = `${activeReview.taskId}/${activeReview.version}`
    if (!firstStarts.has(id)) firstStarts.set(id, activeReview.started ?? activeReview.updated)
  }
  return { attempts, priorUse, activeReview, firstStarts, versions, freshAvailable, reviewInProgress }
}

// Use the explicit last activity to break ties, even when a review and a lesson
// share an ID. If that activity belongs to the other course, prefer the later entry.
export function latestRun(book: Book, accept: (run: Run) => boolean) {
  const last = book.last && (book.lastMode === 'review' ? book.reviews : book.runs)?.[book.last]
  let latest: Run | undefined
  for (const run of [...Object.values(book.runs), ...Object.values(book.reviews ?? {})]) {
    if (!accept(run)) continue
    if (!latest || run.updated > latest.updated || (run.updated === latest.updated && latest !== last))
      latest = run
  }
  return latest
}

export function returning(book: Book, now: number, course?: CourseId) {
  const relevant = (record: { conceptId: string }) => {
    const owner = lessonOwner(record.conceptId)
    return owner !== undefined && (!course || owner === course)
  }
  const latest = Math.max(
    latestRun(book, relevant)?.updated ?? 0,
    book.stops?.findLast(relevant)?.at ?? 0,
    book.attempts.findLast(relevant)?.at ?? 0,
  )
  return latest > 0 && now - latest > 30 * 60 * 1000
}
