import type { PythonDraft } from '../engine/python/draft'
import type { Checks } from '../engine/types'
import type { Pattern } from '../engine/code/pattern'
import type { Feedback, Lesson, Task } from '../engine/types'
import { validFeedback } from '../engine/plugin'
import { afterFeedback } from './feedback'

export const key = 'cslearnhub.guest.v1'

export type Mode = 'learn' | 'review'
export interface Run {
  hintAt?: number
  started?: number
  conceptId: string
  lessonVersion: number
  taskId: string
  version: number
  answer: string
  help: number
  tries: number
  feedback?: Feedback
  complete: boolean
  updated: number
}

export interface Attempt {
  hintAt?: number
  first?: boolean
  fresh?: boolean
  started?: number
  conceptId: string
  lessonVersion: number
  taskId: string
  version: number
  at: number
  role: Task['role']
  answer: string
  help: number
  ok: boolean
  independent: boolean
  message: string
}

export interface StoppingPoint {
  conceptId: string
  mode: Mode
  at: number
  choice?: string
}

export type SavedProject = { id: string; updated: number; answer: string }
export interface WorkshopDraft {
  course: string
  tool: string
  version: number
  answer: string
}
// A surviving draft may prove that a task was submitted even when the result
// is unreadable. Keep the identity, never a reconstructed answer or score.
export type PriorUse = Pick<Run, 'conceptId' | 'taskId' | 'version'> & { started: number }
export interface Book {
  plugins?: WorkshopDraft[]
  python?: Record<string, PythonDraft>
  priorUse?: PriorUse[]
  projects?: SavedProject[]
  archived?: Run[]
  stops?: StoppingPoint[]
  schema: 1
  runs: Record<string, Run>
  attempts: Attempt[]
  reviews?: Record<string, Run>
  lastMode?: Mode
  last?: string
  postcard?: string
  pattern?: Pattern
}

export const emptyBook = (): Book => ({ schema: 1, runs: {}, attempts: [] })

function sameTask(attempt: Attempt | PriorUse, lesson: Lesson, task: Task) {
  return (
    attempt.conceptId === lesson.id && attempt.taskId === task.id && attempt.version === task.version
  )
}

export function tried(book: Book, lesson: Lesson, task: Task) {
  return (
    book.attempts.some((a) => sameTask(a, lesson, task)) ||
    !!book.priorUse?.some((a) => sameTask(a, lesson, task))
  )
}

/** Prefer a related new problem after challenge feedback. Otherwise offer
 * unseen tasks in authored order, then the least recently attempted one. */
export function recommendation(book: Book, lesson: Lesson): { task: Task; reason?: string } {
  const lastSeen = new Map<string, number>()
  const attempts = book.attempts.filter((a) => a.conceptId === lesson.id)
  const { unresolved: issue } = afterFeedback(book, lesson, attempts)
  for (const use of book.priorUse ?? []) {
    if (use.conceptId === lesson.id) lastSeen.set(`${use.taskId}/${use.version}`, 0)
  }
  for (const [i, a] of attempts.entries()) {
    if (a.role === 'review') lastSeen.set(`${a.taskId}/${a.version}`, i + 1)
  }
  const rank = (t: Task) => lastSeen.get(`${t.id}/${t.version}`) ?? -1
  const challenge = lesson.steps.at(-1)
  const link = lesson.afterFeedback
  if (link && issue && issue.taskId === challenge?.id && issue.version === challenge.version) {
    const task = lesson.reviews.find((t) => t.id === link.id)
    if (task && rank(task) === -1) return { task, reason: link.reason }
  }
  return { task: [...lesson.reviews].sort((a, b) => rank(a) - rank(b))[0] }
}

export function nextReview(book: Book, lesson: Lesson) {
  return recommendation(book, lesson).task
}

export type Action =
  | {
      type: 'edit' | 'hint' | 'check' | 'next' | 'start' | 'replay'
      answer?: string
      reviewId?: string
    }
  | { type: 'checked'; book: Book; snapshot: Run; feedback: Feedback }

/** Capture the activity checks included in this download. Nothing is registered globally. */
export function actionsFor({ initialAnswer, check, isLive, validDraft }: Checks) {
  function fresh(lesson: Lesson, task: Task, now: number): Run {
    return {
      conceptId: lesson.id,
      lessonVersion: lesson.version,
      taskId: task.id,
      version: task.version,
      answer: initialAnswer(task),
      help: 0,
      tries: 0,
      complete: false,
      updated: now,
      started: now,
    }
  }

  function currentRun(book: Book, lesson: Lesson, mode: Mode = 'learn'): Run {
    const reviewing = mode === 'review'
    const run = (reviewing ? book.reviews : book.runs)?.[lesson.id]
    const task = (reviewing ? lesson.reviews : lesson.steps).find((step) => step.id === run?.taskId)
    // A withdrawn plugin can come back with a tighter draft format.
    // storageFor archives the old answer when we return a fresh run.
    if (
      task &&
      run &&
      task.version === run.version &&
      (task.activity.kind !== 'plugin' || validDraft(task, run.answer))
    )
      return run
    return fresh(lesson, task ?? (reviewing ? nextReview(book, lesson) : lesson.steps[0]), 0)
  }

  function apply(book: Book, lesson: Lesson, action: Action, now: number, mode: Mode = 'learn'): Book {
    const reviewing = mode === 'review'
    const previous = currentRun(book, lesson, mode)
    if (action.type === 'replay') {
      if (reviewing || !previous.complete) return book
      const recorded = book.stops?.some((p) => p.conceptId === lesson.id && p.mode === 'learn')
      const point: StoppingPoint = { conceptId: lesson.id, mode: 'learn', at: previous.updated }
      return {
        ...book,
        last: lesson.id,
        lastMode: 'learn',
        stops: recorded ? book.stops : [...(book.stops ?? []), point],
        runs: { ...book.runs, [lesson.id]: fresh(lesson, lesson.steps[0], now) },
      }
    }
    let begin: Task | undefined
    if (action.type === 'start' && action.reviewId !== undefined) {
      if (!reviewing || (book.reviews?.[lesson.id] && !previous.complete && previous.started !== 0))
        return book
      begin = lesson.reviews.find((t) => t.id === action.reviewId)
      if (!begin) return book
    } else if (reviewing && (previous.complete || previous.started === 0) && action.type === 'start')
      begin = nextReview(book, lesson)
    let run = begin
      ? fresh(lesson, begin, now)
      : { ...previous, updated: now, started: previous.started || now }
    const tasks = reviewing ? lesson.reviews : lesson.steps
    const index = tasks.findIndex((t) => t.id === run.taskId)
    const task = tasks[index]
    if (run.complete || (run.feedback?.ok && action.type !== 'next')) return book
    let attempts = book.attempts
    switch (action.type) {
      case 'start':
        break
      case 'edit':
        run.answer = action.answer ?? ''
        if (task.activity.kind === 'plugin' && !validDraft(task, run.answer)) return book
        delete run.feedback
        break
      case 'hint':
        run.hintAt ??= now
        run.help = Math.min(task.hints.length, run.help + 1)
        break
      case 'check':
      case 'checked': {
        // A plugin result belongs to one submission. An edit, hint, restore,
        // second tab or previous result changes the book, even on the same tick.
        if (action.type === 'checked') {
          const { snapshot, feedback } = action
          if (
            action.book !== book ||
            task.activity.kind !== 'plugin' ||
            snapshot.conceptId !== lesson.id ||
            snapshot.taskId !== task.id ||
            snapshot.version !== task.version ||
            snapshot.answer !== run.answer ||
            snapshot.help !== run.help ||
            snapshot.tries !== run.tries ||
            !validFeedback(feedback)
          )
            return book
        } else if (isLive?.(task)) return book
        const feedback = action.type === 'checked' ? action.feedback : check(task, run.answer)
        run.feedback = feedback
        const first = !run.tries
        const fresh = !tried(book, lesson, task)
        const independent =
          feedback.ok &&
          first &&
          fresh &&
          !run.help &&
          (task.role === 'challenge' || task.role === 'review')
        attempts = [
          ...attempts,
          {
            conceptId: lesson.id,
            lessonVersion: lesson.version,
            taskId: task.id,
            role: task.role,
            version: task.version,
            at: now,
            answer: run.answer,
            help: run.help,
            ...(run.hintAt === undefined ? {} : { hintAt: run.hintAt }),
            started: run.started,
            ok: feedback.ok,
            message: feedback.message,
            independent,
            first,
            fresh,
          },
        ]
        run.tries++
        break
      }
      case 'next': {
        if (!run.feedback?.ok) return book
        const next = tasks[index + 1]
        if (!reviewing && next) run = fresh(lesson, next, now)
        else run.complete = true
        break
      }
    }
    if (run.complete)
      book = { ...book, stops: [...(book.stops ?? []), { conceptId: lesson.id, mode, at: now }] }
    const store = reviewing ? 'reviews' : 'runs'
    return {
      ...book,
      last: lesson.id,
      lastMode: mode,
      attempts,
      [store]: { ...book[store], [lesson.id]: run },
    }
  }

  return { currentRun, apply }
}
