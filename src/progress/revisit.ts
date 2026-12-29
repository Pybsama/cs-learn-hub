import { validDraft } from '../engine/check'
import type { Lesson, Task } from '../engine/types'
import { emptyBook, type Attempt, type actionsFor } from './book'

export interface SavedTry {
  task: Task
  attempt: Attempt
  number: number
  href: string
}

/** History can contain superseded or unreadable work. Never put answer text or dates in a link. */
export function savedTries(lesson: Lesson, attempts: Attempt[]): SavedTry[] {
  const tasks = new Map([...lesson.steps, ...lesson.reviews].map((task) => [task.id, task]))
  const counts = new Map<string, number>()
  const list: SavedTry[] = []
  for (const attempt of attempts) {
    if (attempt.conceptId !== lesson.id) continue
    const task = tasks.get(attempt.taskId)
    if (!task || task.version !== attempt.version || task.role !== attempt.role) continue
    const number = (counts.get(task.id) ?? 0) + 1
    counts.set(task.id, number)
    if (!validDraft(task, attempt.answer)) continue
    list.push({
      task,
      attempt,
      number,
      href: `#/review/${lesson.id}/${task.id}/${task.version}/${number}`,
    })
  }
  return list.reverse()
}

// Start with editable input. A rerun uses today's checker, not a saved verdict.
export function copyTry(
  lesson: Lesson,
  { task, attempt }: SavedTry,
  actions: ReturnType<typeof actionsFor>,
) {
  const topic = { ...lesson, steps: [task] }
  const book = actions.apply(emptyBook(), topic, { type: 'edit', answer: attempt.answer }, 0)
  return { topic, book }
}
