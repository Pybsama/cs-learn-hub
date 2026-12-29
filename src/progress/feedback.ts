import type { Attempt, Book } from './book'
import type { Lesson } from '../engine/types'

type TaskKey = Pick<Attempt, 'taskId' | 'version'>
type FeedbackPoint = TaskKey & { at: number; index: number }

/** The learner can keep a lesson and a review open at once. A draft already
 * started before feedback is still their own work but cannot show what changed. */
export function afterFeedback(book: Book, lesson: Lesson, attempts: Attempt[]) {
  let first: FeedbackPoint | undefined
  let latest: FeedbackPoint | undefined
  function note({ taskId, version }: TaskKey, at: number, index: number) {
    const point = { taskId, version, at, index }
    if (!first || at < first.at) first = point
    if (!latest || at >= latest.at) latest = point
  }
  for (const [i, a] of attempts.entries()) {
    if (a.help) note(a, a.hintAt ?? a.at, i)
    if (!a.ok) note(a, a.at, i)
  }
  for (const run of [book.runs[lesson.id], book.reviews?.[lesson.id]]) {
    if (!run?.help || run.complete) continue
    // While the draft is open, a hint is real help even without a submission.
    if (run.hintAt !== undefined || !run.tries) note(run, run.hintAt ?? run.updated, attempts.length)
  }
  function startedAfter(a: Attempt, i: number, point?: FeedbackPoint) {
    if (!point || a.taskId === point.taskId) return false
    const started = a.started ?? a.at
    return started > point.at || (started === point.at && i > point.index)
  }
  const trial = attempts.find((a, i) => {
    const fresh = a.first && a.fresh && (a.role === 'challenge' || a.role === 'review')
    return (a.independent || fresh) && startedAfter(a, i, first)
  })
  const recovery = attempts.find((a, i) => a.independent && startedAfter(a, i, first))
  const resolved = attempts.some((a, i) => a.independent && startedAfter(a, i, latest))
  return { first, trial, recovery, unresolved: resolved ? undefined : latest }
}
