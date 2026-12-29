import type { Checks } from '../engine/types'
import type { Book, WorkshopDraft } from './book'
import { workshopDraft } from './storage'

type WorkshopChecks = Required<Pick<Checks, 'pluginVersion' | 'validPluginDraft'>>

/** A backup contains values only. A validator from a currently loaded course
 * must accept a draft before its editor can see it. */
export function workshopsFor({ pluginVersion, validPluginDraft }: WorkshopChecks) {
  function compatible({ course, tool, version, answer }: WorkshopDraft) {
    return pluginVersion(course, tool) === version && validPluginDraft(course, tool, answer)
  }

  function read(book: Book, course: string, tool: string, version: number) {
    return book.plugins?.findLast(
      (d) => d.course === course && d.tool === tool && d.version === version && compatible(d),
    )?.answer
  }

  function edit(book: Book, course: string, tool: string, version: number, answer?: string): Book {
    if (read(book, course, tool, version) === answer) return book
    if (answer !== undefined) {
      const draft = { course, tool, version, answer }
      if (!workshopDraft(draft) || !compatible(draft)) return book
    }
    // Leave old formats in place so an update or reset cannot destroy them.
    const plugins = (book.plugins ?? []).filter(
      (d) => d.course !== course || d.tool !== tool || d.version !== version || !compatible(d),
    )
    if (answer !== undefined) plugins.push({ course, tool, version, answer })
    return { ...book, plugins }
  }

  function restoredLink(book: Book) {
    const draft = book.plugins?.findLast(compatible)
    if (draft) return `#/${draft.course}/tools/${draft.tool}`
  }

  function unavailable(book: Book, lessons: { has(id: string): boolean }) {
    const missing = new Set<string>()
    for (const entries of [
      Object.values(book.runs),
      Object.values(book.reviews ?? {}),
      book.attempts,
      book.priorUse,
      book.stops,
    ]) {
      for (const { conceptId } of entries ?? []) if (!lessons.has(conceptId)) missing.add(conceptId)
    }
    const drafts = book.plugins?.filter((d) => !compatible(d)).length ?? 0
    const count = drafts + missing.size
    if (!count) return
    const label = count === 1 ? '1 saved item is' : `${count} saved items are`
    return `${label} unavailable. Your backup keeps this work. Compatible lessons and workshop drafts will reopen when the course or tool returns.`
  }
  return { read, edit, restoredLink, unavailable }
}
