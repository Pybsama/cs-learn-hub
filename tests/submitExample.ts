import { actions } from '../src/curriculum'
import { isLive } from '../src/engine/check'
import type { Lesson, Task } from '../src/engine/types'
import type { Action, Book, Mode } from '../src/progress/book'

// For testing progress state transitions only. Browser journeys submit the real program.
export function submission(
  book: Book,
  lesson: Lesson,
  task: Task,
  ok = true,
  mode: Mode = 'learn',
): Action {
  return isLive(task)
    ? {
        type: 'checked',
        book,
        snapshot: actions.currentRun(book, lesson, mode),
        feedback: { ok, message: ok ? 'Accepted' : 'Retry' },
      }
    : { type: 'check' }
}
