import type { Lesson, Task } from '../engine/types'
import { recommendation, type Attempt, type Book } from './book'
import { evidence } from './evidence'

export interface Revisit {
  attempt: Attempt
  task?: Task
  correction?: Attempt
}

/** Walk backwards so each decision is paired with the next successful submission
 * on that exact activity, even when the learner has since replayed the lesson. */
export function feedbackHistory(attempts: Attempt[], lesson: Lesson): Revisit[] {
  const history: Revisit[] = []
  const key = (id: string, version: number) => `${id}/${version}`
  const tasks = new Map([...lesson.steps, ...lesson.reviews].map((t) => [key(t.id, t.version), t]))
  const solutions = new Map<string, Attempt>()
  for (let i = attempts.length - 1; i >= 0; i--) {
    const attempt = attempts[i]
    if (attempt.conceptId !== lesson.id) continue
    const id = key(attempt.taskId, attempt.version)
    const task = tasks.get(id)
    if (!attempt.ok) {
      history.push({ attempt, task, correction: solutions.get(id) })
    } else {
      // Older backups recorded the help used but did not mark first attempts.
      if (attempt.help && attempt.first !== false) history.push({ attempt, task })
      solutions.set(id, attempt)
    }
  }
  return history
}

export type ReviewFilters = { query: string; focus: (typeof reviewChoices)[number][0] }

export const reviewChoices = [
  ['', 'All my topics'],
  ['unfinished', 'Unfinished work'],
  ['feedback', 'Feedback history'],
  ['fresh', 'Fresh challenges'],
  ['recall', 'Ready for recall'],
  ['familiar', 'Familiar challenges'],
] as const

export function recordFor(book: Book, lesson: Lesson, now: number, focus: ReviewFilters['focus'] = '') {
  const data = evidence(book, lesson, now)
  // A damaged draft can be set aside while its attempts and stopping points
  // survive. These still belong in Review, but they are not resumable drafts.
  const stops = book.stops?.filter((point) => point.conceptId === lesson.id) ?? []
  if (!data.run && !data.activeReview && !data.attempts.length && !stops.length) return
  const { restartLesson } = data
  const reviewed =
    data.attempts.some((a) => a.role === 'review') || stops.some((s) => s.mode === 'review')
  const history = feedbackHistory(data.attempts, lesson)
  const priority = data.reviewInProgress
    ? 0
    : data.due
      ? 1
      : data.needsPractice
        ? 2
        : data.complete
          ? 3
          : 4
  let at = Math.max(data.activeReview?.updated ?? 0, data.run?.updated ?? 0)
  for (const attempt of data.attempts) at = Math.max(at, attempt.at)
  for (const stop of stops) at = Math.max(at, stop.at)
  const canReview = !!(data.complete || data.needsPractice || data.activeReview || reviewed)
  const visited = new Set(data.attempts.map((a) => `${a.taskId}/${a.version}`))
  for (const use of data.priorUse) visited.add(`${use.taskId}/${use.version}`)
  const replays = new Set(lesson.reviews.filter((t) => visited.has(`${t.id}/${t.version}`)))
  const replay = focus === 'familiar' && data.freshAvailable ? replays.values().next().value : undefined
  const suggested =
    canReview && !data.reviewInProgress
      ? replay
        ? { task: replay }
        : recommendation(book, lesson)
      : undefined
  const next = data.reviewInProgress
    ? lesson.reviews.find((t) => t.id === data.activeReview?.taskId)
    : suggested?.task
  const filters = {
    '': true,
    unfinished: !!(data.reviewInProgress || (data.run && !data.run.complete)),
    feedback: history.length > 0,
    fresh: canReview && !data.reviewInProgress && data.freshAvailable,
    recall: !!data.due,
    familiar: canReview && !data.reviewInProgress && replays.size > 0,
  }
  for (const run of [data.run, data.activeReview]) if (run) visited.add(`${run.taskId}/${run.version}`)
  const titles = [...lesson.steps, ...lesson.reviews]
    .filter((t) => visited.has(`${t.id}/${t.version}`))
    .map((t) => t.title)
  return {
    data,
    history,
    lesson,
    next,
    reason: suggested?.reason,
    replays,
    restartLesson,
    filters,
    titles,
    priority,
    at,
  }
}
export type ReviewRecord = NonNullable<ReturnType<typeof recordFor>>
