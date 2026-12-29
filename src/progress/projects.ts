import type { Book, SavedProject } from './book'
import { type Project, readProject, validProject, createProject } from '../engine/studio/project'

type Action = { type: 'remove'; id: string } | { type: 'add' | 'edit'; project: SavedProject }
export function changeProjects(shelf: SavedProject[], action: Action) {
  if (action.type === 'remove') return shelf.filter((p) => p.id !== action.id)
  const next = action.project
  if (action.type === 'add') return shelf.some((p) => p.id === next.id) ? shelf : [next, ...shelf]
  // A stale editor should not recreate a project removed in another tab.
  return shelf.map((p) => (p.id === next.id ? next : p))
}
export function projectId(shelf: SavedProject[], now: number) {
  const ids = new Set(shelf.map((p) => p.id))
  let number = now
  while (ids.has(`p-${number.toString(36)}`)) number++
  return `p-${number.toString(36)}`
}

export type Entry = { id: string; project: Project; locked: boolean; updated: number }
export function collection(book: Book): Entry[] {
  const result: Entry[] = (book.projects ?? []).map((p) => ({
    id: p.id,
    project: readProject(p.answer),
    locked: false,
    updated: p.updated,
  }))
  // Keep lesson records as immutable snapshots, even when the course is replayed.
  for (const [i, attempt] of book.attempts.entries()) {
    if (
      attempt.conceptId === 'studio' &&
      attempt.taskId === 'own' &&
      attempt.ok &&
      validProject(attempt.answer)
    ) {
      result.push({
        id: `lesson-${i + 1}`,
        project: readProject(attempt.answer),
        locked: true,
        updated: attempt.at,
      })
    }
  }
  return result.sort((a, b) => b.updated - a.updated)
}
export function copyProject(p: Project): Project {
  return { ...createProject(p.device), goal: p.goal, tests: structuredClone(p.tests) }
}
export function importProject(s: string): Project {
  if (!validProject(s)) throw Error('Choose an editable pocket project file from CS Learn Hub.')
  return readProject(s)
}
