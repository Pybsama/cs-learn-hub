import type { PyLab } from '../../engine/pyLab'
import type { Lesson } from '../../engine/types'
import type { Concept } from '../opening'
import { task, type Exercise } from '../task'

export interface PythonUnit {
  concept: Concept
  lesson: Lesson
  question: string
  keywords: string
}

export function pyTask(exercise: Omit<Exercise<PyLab>, 'action'> & { action?: string }) {
  return task({
    ...exercise,
    action: exercise.action ?? (exercise.activity.mode === 'build' ? 'Check program' : 'Check output'),
  })
}
